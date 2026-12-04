import {DatabaseSync} from 'node:sqlite';
import {readFileSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

export function openDatabase(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), {recursive:true});
  const sqlite = new DatabaseSync(filename);
  sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL');
  sqlite.exec('CREATE TABLE IF NOT EXISTS local_migrations (tag TEXT PRIMARY KEY)');
  const migrationDir = new URL('../drizzle/',import.meta.url);
  const {entries} = JSON.parse(readFileSync(new URL('meta/_journal.json',migrationDir),'utf8'));
  for (const {tag} of entries) {
    sqlite.exec('BEGIN IMMEDIATE');
    try {
      if (!sqlite.prepare('SELECT tag FROM local_migrations WHERE tag=?').get(tag)) {
        sqlite.exec(readFileSync(new URL(tag+'.sql',migrationDir),'utf8'));
        sqlite.prepare('INSERT INTO local_migrations VALUES (?)').run(tag);
      }
      sqlite.exec('COMMIT');
    } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
  }
  function statement(sql, args=[]) {
    const prepared=sqlite.prepare(sql);
    return {
      bind: (...values)=>statement(sql,values),
      first: ()=>prepared.get(...args)??null,
      all: ()=>({results:prepared.all(...args)}),
      run: ()=>({meta:{changes:prepared.run(...args).changes}})
    };
  }
  return {
    prepare: statement,
    batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results=statements.map(s=>s.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
    close: ()=>sqlite.close()
  };
}
