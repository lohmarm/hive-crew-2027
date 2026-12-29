import { artists } from '../src/data/lineup.ts'
import { stages } from '../src/data/stages.ts'
import { writeFileSync } from 'node:fs'

const q = (value: string) =>
  "'" + value.replaceAll("'", "''") + "'"

const sql = [
  'BEGIN;',
  `INSERT INTO public.stages (id, name, color, emoji)
   VALUES ${stages.map(s =>
     `(${q(s.id)}, ${q(s.name)}, ${q(s.color)}, ${q(s.emoji)})`
   ).join(',\n')}
   ON CONFLICT (id) DO UPDATE SET
     name = EXCLUDED.name,
     color = EXCLUDED.color,
     emoji = EXCLUDED.emoji;`,

  `INSERT INTO public.artists (id, name, stage_id)
   VALUES ${artists.map(a =>
     `(${q(a.id)}, ${q(a.name)}, ${q(a.stageId)})`
   ).join(',\n')}
   ON CONFLICT (id) DO UPDATE SET
     name = EXCLUDED.name,
     stage_id = EXCLUDED.stage_id;`,

  'COMMIT;'
].join('\n\n')

writeFileSync('supabase/import-lineup.sql', sql)

console.log(`${stages.length} Stages exportiert`)
console.log(`${artists.length} Sets exportiert`)
console.log('SQL-Datei erfolgreich erstellt')
