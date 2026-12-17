import { motion } from 'framer-motion';
import { Folder, FolderPlus, MoreHorizontal, Play, Plus, Sparkles, Copy, Pencil, Trash2, ChevronRight, Wand2, FolderInput } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { nav } from '../lib/router';
import { Button, Card, Confirm, Empty, Field, Header, Input, Segmented, Sheet, toast } from '../components/ui';
import { PROGRAMS } from '../data/programs';
import { getExercise, unsplash, cn } from '../lib/utils';
import * as A from '../lib/actions';
import type { Routine } from '../lib/types';

export const FREE_ROUTINE_LIMIT = 5;

export default function Routines() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const [tab, setTab] = useState<'mine' | 'programs'>('mine');
  const [folderSheet, setFolderSheet] = useState<{ id?: string; name: string } | null>(null);
  const [menu, setMenu] = useState<Routine | null>(null);
  const [move, setMove] = useState<Routine | null>(null);
  const [delR, setDelR] = useState<Routine | null>(null);
  const [delF, setDelF] = useState<string | null>(null);

  const start = (r: Routine) => {
    if (s.active) { toast(t('Du har redan ett pågående pass', 'You already have an active workout'), 'info'); nav('/workout'); return; }
    A.startWorkout(r); nav('/workout');
  };
  const newRoutine = () => {
    if (!s.pro.active && s.routines.length >= FREE_ROUTINE_LIMIT) { toast(t('Gratisversionen har max 5 rutiner', 'Free plan allows 5 routines'), 'info'); nav('/paywall'); return; }
    nav('/routine/new');
  };
  const groups = [...s.folders.map((f) => ({ id: f.id as string | null, name: f.name })), { id: null, name: t('Utan mapp', 'No folder') }];

  return (
    <div>
      <Header title={t('Pass', 'Workouts')} right={tab === 'mine' ? <Button size="sm" icon={<Plus size={16} />} onClick={newRoutine}>{t('Ny rutin', 'New routine')}</Button> : undefined} />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'mine', label: t('Mina rutiner', 'My routines') }, { value: 'programs', label: t('Program', 'Programs') }]} />

      {tab === 'mine' ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" icon={<Play size={18} />} onClick={() => { if (s.active) { nav('/workout'); return; } A.startWorkout(null); nav('/workout'); }}>{t('Tomt pass', 'Empty workout')}</Button>
            <Button variant="secondary" size="lg" icon={<FolderPlus size={18} />} onClick={() => setFolderSheet({ name: '' })}>{t('Ny mapp', 'New folder')}</Button>
          </div>
          {!s.pro.active && <p className="mt-3 text-xs text-muted text-center">{t(`${s.routines.length} av ${FREE_ROUTINE_LIMIT} rutiner i gratisversionen · `, `${s.routines.length} of ${FREE_ROUTINE_LIMIT} routines on free · `)}<button className="text-accent font-semibold" onClick={() => nav('/paywall')}>{t('Obegränsat med Pro', 'Unlimited with Pro')}</button></p>}
          {s.routines.length === 0 && (
            <Empty icon={<Sparkles size={26} />} title={t('Inga rutiner än', 'No routines yet')} body={t('Bygg din första rutin eller välj ett färdigt program.', 'Build your first routine or pick a ready-made program.')}
              action={<div className="flex gap-2"><Button onClick={newRoutine}>{t('Skapa rutin', 'Create routine')}</Button><Button variant="secondary" onClick={() => setTab('programs')}>{t('Program', 'Programs')}</Button></div>} />
          )}
          {groups.map((g) => {
            const rs = s.routines.filter((r) => r.folderId === g.id);
            if (!rs.length && g.id === null) return null;
            return (
              <section key={g.id || 'none'} className="mt-6">
                <div className="mb-2 flex items-center gap-2">
                  <Folder size={17} className="text-accent" />
                  <h2 className="flex-1 font-bold">{g.name} <span className="text-muted font-semibold">· {rs.length}</span></h2>
                  {g.id && <>
                    <button className="h-9 w-9 grid place-items-center rounded-xl text-muted hover:bg-fg/5" aria-label={t('Byt namn på mapp', 'Rename folder')} onClick={() => setFolderSheet({ id: g.id!, name: g.name })}><Pencil size={15} /></button>
                    <button className="h-9 w-9 grid place-items-center rounded-xl text-muted hover:bg-fg/5" aria-label={t('Ta bort mapp', 'Delete folder')} onClick={() => setDelF(g.id)}><Trash2 size={15} /></button>
                  </>}
                </div>
                {rs.length === 0 ? <p className="text-sm text-muted rounded-2xl border border-dashed border-line p-4 text-center">{t('Tom mapp – flytta hit en rutin via menyn.', 'Empty folder – move a routine here via its menu.')}</p> : (
                  <div className="space-y-3">
                    {rs.map((r, i) => (
                      <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass rounded-3xl p-4">
                        <div className="flex items-start gap-2">
                          <button className="flex-1 text-left min-w-0" onClick={() => nav('/routine/' + r.id)}>
                            <h3 className="text-lg font-extrabold">{r.name}</h3>
                            <p className="text-sm text-muted line-clamp-2">{r.items.map((it) => exName(getExercise(it.exerciseId, s.customExercises), lang).replace(/ \(.*\)/, '')).join(', ') || t('Inga övningar', 'No exercises')}</p>
                          </button>
                          <button className="h-10 w-10 grid place-items-center rounded-xl bg-fg/[0.06]" aria-label={t('Fler val', 'More')} onClick={() => setMenu(r)}><MoreHorizontal size={18} /></button>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <span className="text-xs font-semibold text-muted flex-1">{r.items.length} {t('övningar', 'exercises')} · {r.items.reduce((a, b) => a + b.sets, 0)} set · ~{Math.round(r.items.reduce((a, b) => a + b.sets * (45 + b.restSec), 0) / 60)} min</span>
                          <Button size="sm" icon={<Play size={15} fill="currentColor" />} disabled={!r.items.length} onClick={() => start(r)}>{t('Starta', 'Start')}</Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </>
      ) : (
        <div className="mt-4 space-y-4">
          <Card onClick={() => nav('/generator')} className="!p-5 relative overflow-hidden bg-gradient-to-br from-accent/25 to-transparent">
            <div className="absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-accent/25 blur-2xl" />
            <div className="relative flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-accent-400 to-accent-600 grid place-items-center text-white shadow-glow"><Wand2 size={26} /></div>
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1"><Sparkles size={12} />IRON Pro</p>
                <h3 className="text-lg font-extrabold">{t('Smart programgenerator', 'Smart program generator')}</h3>
                <p className="text-sm text-muted">{t('Skräddarsytt efter mål, nivå, dagar och utrustning.', 'Tailored to your goal, level, days and equipment.')}</p>
              </div>
              <ChevronRight className="text-muted" />
            </div>
          </Card>
          {PROGRAMS.map((p, i) => (
            <motion.button key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => nav('/program/' + p.id)}
              className="relative block w-full overflow-hidden rounded-[26px] h-44 text-left shadow-soft">
              <img src={unsplash(p.image, 800)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
              <div className="absolute bottom-0 p-5 text-white">
                <div className="flex gap-1.5 mb-1.5">
                  <span className="rounded-full bg-white/20 backdrop-blur px-2 py-0.5 text-[11px] font-bold">{p.days_.length === p.days ? p.days : p.days} {t('dagar/v', 'days/wk')}</span>
                  <span className="rounded-full bg-white/20 backdrop-blur px-2 py-0.5 text-[11px] font-bold">{{ beginner: t('Nybörjare', 'Beginner'), intermediate: t('Medel', 'Intermediate'), advanced: t('Avancerad', 'Advanced') }[p.level]}</span>
                  {p.home && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold">{t('Hemma', 'Home')}</span>}
                </div>
                <h3 className="text-2xl font-black">{lang === 'sv' ? p.sv : p.en}</h3>
                <p className="text-sm text-white/75 line-clamp-1">{lang === 'sv' ? p.descSv : p.descEn}</p>
              </div>
            </motion.button>
          ))}
        </div>
      )}

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}>
        {menu && <div className="grid gap-2">
          <Item icon={<Play size={18} />} label={t('Starta pass', 'Start workout')} onClick={() => { const r = menu; setMenu(null); start(r); }} />
          <Item icon={<Pencil size={18} />} label={t('Redigera', 'Edit')} onClick={() => { nav('/routine/' + menu.id); setMenu(null); }} />
          <Item icon={<Copy size={18} />} label={t('Duplicera', 'Duplicate')} onClick={() => { if (!s.pro.active && s.routines.length >= FREE_ROUTINE_LIMIT) { setMenu(null); nav('/paywall'); return; } A.duplicateRoutine(menu.id); setMenu(null); toast(t('Rutin duplicerad', 'Routine duplicated')); }} />
          <Item icon={<FolderInput size={18} />} label={t('Flytta till mapp', 'Move to folder')} onClick={() => { setMove(menu); setMenu(null); }} />
          <Item icon={<Trash2 size={18} />} danger label={t('Ta bort', 'Delete')} onClick={() => { setDelR(menu); setMenu(null); }} />
        </div>}
      </Sheet>
      <Sheet open={!!move} onClose={() => setMove(null)} title={t('Flytta till mapp', 'Move to folder')}>
        <div className="grid gap-2">
          {[...s.folders, { id: null as unknown as string, name: t('Utan mapp', 'No folder') }].map((f) => (
            <Item key={f.id || 'none'} icon={<Folder size={18} />} label={f.name} active={move?.folderId === f.id} onClick={() => { if (move) A.saveRoutine({ ...move, folderId: f.id }); setMove(null); toast(t('Flyttad', 'Moved')); }} />
          ))}
        </div>
      </Sheet>
      <FolderSheet value={folderSheet} onClose={() => setFolderSheet(null)} />
      <Confirm open={!!delR} onClose={() => setDelR(null)} danger title={t('Ta bort rutinen?', 'Delete routine?')} body={t('Dina loggade pass påverkas inte.', 'Your logged workouts are not affected.')} confirm={t('Ta bort', 'Delete')} cancel={t('Avbryt', 'Cancel')} onConfirm={() => { if (delR) A.deleteRoutine(delR.id); toast(t('Rutin borttagen', 'Routine deleted'), 'info'); }} />
      <Confirm open={!!delF} onClose={() => setDelF(null)} danger title={t('Ta bort mappen?', 'Delete folder?')} body={t('Rutinerna i mappen flyttas till "Utan mapp".', 'Routines inside are moved to "No folder".')} confirm={t('Ta bort', 'Delete')} cancel={t('Avbryt', 'Cancel')} onConfirm={() => { if (delF) A.deleteFolder(delF); }} />
    </div>
  );
}

function Item({ icon, label, onClick, danger, active }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean; active?: boolean }) {
  return <button onClick={onClick} className={cn('flex items-center gap-3 h-14 rounded-2xl px-4 font-semibold text-left', danger ? 'text-red-500 bg-red-500/10' : active ? 'bg-accent/15 text-accent' : 'bg-fg/[0.05]')}>{icon}{label}</button>;
}

function FolderSheet({ value, onClose }: { value: { id?: string; name: string } | null; onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const open = !!value;
  const cur = touched ? name : value?.name || '';
  const err = cur.trim().length < 1 ? t('Ange ett namn', 'Enter a name') : null;
  return (
    <Sheet open={open} onClose={() => { setTouched(false); setName(''); onClose(); }} title={value?.id ? t('Byt namn', 'Rename folder') : t('Ny mapp', 'New folder')}>
      <Field label={t('Mappnamn', 'Folder name')} error={touched ? err : null}><Input value={cur} onChange={(e) => { setTouched(true); setName(e.target.value); }} placeholder={t('t.ex. Sommarform', 'e.g. Summer cut')} maxLength={30} /></Field>
      <Button className="mt-4" block disabled={!!err} onClick={() => { if (value?.id) A.renameFolder(value.id, cur.trim()); else A.addFolder(cur.trim()); toast(t('Mapp sparad', 'Folder saved')); setTouched(false); setName(''); onClose(); }}>{t('Spara', 'Save')}</Button>
    </Sheet>
  );
}
