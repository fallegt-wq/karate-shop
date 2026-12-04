import { getSqliteDb } from "../sqlite.js";

// Áður var tengingin milli innskráðs foreldris og iðkanda geymd þannig að
// dálkurinn athletes.phone innihélt textann "me:netfang". Það hafði þrjá galla:
// símanúmerið komst ekki að, starfsmaður gat eytt tengingunni óvart með því
// að slá inn alvöru númer, og iðkandi gat aðeins átt eitt forsjárforeldri.
//
// Hér eru þessi merki flutt yfir í guardians og guardian_athletes. Að því
// loknu er merkið hreinsað úr phone, enda var það aldrei símanúmer.
//
// Aðgerðin er örugg að keyra oftar en einu sinni: hún finnur engin merki eftir
// fyrstu keyrslu og gerir þá ekkert.
export default function migrateGuardianTags() {
  const db = getSqliteDb();

  const tagged = db
    .prepare(
      `
      SELECT id, club_id, phone
      FROM athletes
      WHERE phone LIKE 'me:%'
      `
    )
    .all();

  if (!tagged.length) {
    return { migrated: 0, cleared: 0 };
  }

  const findGuardian = db.prepare(
    `SELECT id FROM guardians WHERE club_id = ? AND email = ?`
  );
  const insertGuardian = db.prepare(
    `INSERT INTO guardians (club_id, email) VALUES (?, ?)`
  );
  const linkGuardian = db.prepare(
    `INSERT OR IGNORE INTO guardian_athletes (club_id, guardian_id, athlete_id, relationship)
     VALUES (?, ?, ?, ?)`
  );
  const clearPhone = db.prepare(`UPDATE athletes SET phone = NULL WHERE id = ?`);

  let migrated = 0;
  let cleared = 0;

  const tx = db.transaction(() => {
    for (const row of tagged) {
      const email = String(row.phone || "").slice(3).trim().toLowerCase();

      if (!email.includes("@")) {
        // Ekki raunverulegt merki. Látið ósnert svo ekkert tapist.
        continue;
      }

      let guardian = findGuardian.get(row.club_id, email);

      if (!guardian) {
        insertGuardian.run(row.club_id, email);
        guardian = findGuardian.get(row.club_id, email);
      }

      linkGuardian.run(row.club_id, guardian.id, row.id, "forráðamaður");
      migrated += 1;

      clearPhone.run(row.id);
      cleared += 1;
    }
  });

  tx();

  return { migrated, cleared };
}
