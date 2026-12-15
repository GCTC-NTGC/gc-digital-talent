# gctalent database export

Encrypted dump (weekly by default) of the prod `gctalent` database for the PSC data team. IMTD picks up the file and sends it over MSFT.

- The dump goes straight from `pg_dump` into `gpg`, so no unencrypted copy is written to disk.
- Files are named `gctalent_db_YYYY_MM_DD.dump.gpg` and are written as `.partial` first, then renamed when complete.
- Nomination tables go in empty (structure only) by default. See [Including or excluding nomination data](#including-or-excluding-nomination-data).
- `activity_log` is included because PSC needs it. Its `properties` column still holds nomination history for rows where `subject_type` is `App\Models\TalentNomination`, `App\Models\TalentNominationGroup` or `App\Models\TalentNominationEvent`. Not using those rows is covered by agreement with PSC.

## How the encryption works

The export uses [GnuPG](https://gnupg.org/) public key encryption.

- PSC creates a key pair: a **public key** they send us, and a **private key** that never leaves PSC.
- The script encrypts each export with PSC's public key. Only PSC's private key can decrypt it, so not us, IMTD or anyone who gets hold of the file in transit.
- The public key isn't secret and can be sent by email. What matters is that it really is PSC's, which is why the fingerprint gets confirmed over a separate channel before we use it.
- GnuPG encrypts the file with a random one-time key (AES), then locks that key with PSC's public key. Each export gets a new one-time key.
- The script uses `--trust-model always`, so gpg doesn't ask whether we trust the key. The fingerprint check during setup takes the place of that prompt.

### Setting up the keys, step by step

**PSC side**

1. Create a key pair. Accept the defaults and set a strong passphrase:

   ```sh
   gpg --full-generate-key
   ```

2. Export the public key and send us the file:

   ```sh
   gpg --armor --export their-email@example.ca > psc-public-key.asc
   ```

3. Read us the fingerprint over a separate channel (phone or Teams), not in the same email:

   ```sh
   gpg --fingerprint their-email@example.ca
   ```

4. Back up the private key and passphrase somewhere safe. If it's lost, no export can ever be decrypted again.

**Our side**, on the database VM

5. Import the key as the `postgres` user and check that the fingerprint matches what PSC read out:

   ```sh
   sudo -u postgres gpg --import psc-public-key.asc
   sudo -u postgres gpg --fingerprint
   ```

6. Put the full fingerprint (40 characters, no spaces) in `GPG_RECIPIENTS` in `/etc/gctalent-db-export.env`.

7. Run one export and ask PSC to confirm they can decrypt and restore it:

   ```sh
   gpg --decrypt gctalent_db_YYYY_MM_DD.dump.gpg > gctalent.dump
   createdb -T template0 <their_db>
   pg_restore --no-owner -d <their_db> gctalent.dump
   ```

### Changing or adding keys

- **PSC gives us a new key** (expired, lost or rotated): import the new key, swap the fingerprint in `GPG_RECIPIENTS`, and remove the old one with `sudo -u postgres gpg --delete-keys <old fingerprint>`.
- **More than one recipient**: put several fingerprints in `GPG_RECIPIENTS`, separated by spaces. Each key holder can decrypt the file.
- If a key is missing or expired, the run fails with an error in `journalctl -u gctalent-db-export.service` and no file is written.

## Files

| File                             | Goes to                                |
| -------------------------------- | -------------------------------------- |
| `gctalent-db-export.sh`          | `/usr/local/bin/gctalent-db-export.sh` |
| `gctalent-db-export.env.example` | `/etc/gctalent-db-export.env`          |
| `gctalent-db-export.service`     | `/etc/systemd/system/`                 |
| `gctalent-db-export.timer`       | `/etc/systemd/system/`                 |

## One-time setup on the database VM

Needs `gnupg` and `postgresql-client` (same major version as the server or newer).

1. Install the files:

   ```sh
   sudo install -m 755 gctalent-db-export.sh /usr/local/bin/
   sudo install -m 640 -g postgres gctalent-db-export.env.example /etc/gctalent-db-export.env
   sudo install -m 644 gctalent-db-export.service gctalent-db-export.timer /etc/systemd/system/
   ```

2. Create the output folder. Swap `<imtd-group>` for the group IMTD's transfer process runs as:

   ```sh
   sudo install -d -m 750 -o postgres -g <imtd-group> /var/lib/gctalent-export
   ```

3. Import PSC's public key and set `GPG_RECIPIENTS`, steps 5 and 6 of [Setting up the keys](#setting-up-the-keys-step-by-step).

4. Check the rest of `/etc/gctalent-db-export.env`, including `INCLUDE_NOMINATION_DATA`.

5. Run it once by hand and check the output:

   ```sh
   sudo systemctl daemon-reload
   sudo systemctl start gctalent-db-export.service
   journalctl -u gctalent-db-export.service -n 20
   ls -l /var/lib/gctalent-export
   ```

6. Turn on the schedule:

   ```sh
   sudo systemctl enable --now gctalent-db-export.timer
   systemctl list-timers gctalent-db-export.timer
   ```

## Changing the frequency

Defaults to weekly, Sundays at 02:00. The schedule lives in the systemd timer, not the env file. To change it:

```sh
sudo systemctl edit gctalent-db-export.timer
```

Paste one of these in the editor that opens:

| Frequency                            | Override                        |
| ------------------------------------ | ------------------------------- |
| Daily at 02:00                       | `OnCalendar=*-*-* 02:00:00`     |
| Weekly, Sundays at 02:00 (default)   | `OnCalendar=Sun *-*-* 02:00:00` |
| Every 2 weeks, 1st and 15th at 02:00 | `OnCalendar=*-*-01,15 02:00:00` |
| Monthly, 1st at 02:00                | `OnCalendar=*-*-01 02:00:00`    |

```ini
[Timer]
OnCalendar=
OnCalendar=*-*-01 02:00:00
```

The empty `OnCalendar=` clears the default. Then check the next run time:

```sh
systemctl list-timers gctalent-db-export.timer
```

To go back to the default, run `sudo systemctl revert gctalent-db-export.timer`. Keep `RETENTION_DAYS` longer than the gap between runs so the latest file is always there. See [systemd.time](https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html#Calendar%20Events) for other formats.

## Including or excluding nomination data

Set `INCLUDE_NOMINATION_DATA` in `/etc/gctalent-db-export.env`:

- `false` (default): every table with "nomination" in its name goes in empty, structure only.
- `true`: nomination data is included.

As of December 2026 the pattern matches these 9 tables:

| Table                                                     | Holds                                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| `talent_nominations`                                      | Each nomination: nominator, nominee, reference, rationale              |
| `talent_nomination_groups`                                | One per nominee per event: decisions, notes, comments, referral expiry |
| `talent_nomination_events`                                | Nomination events                                                      |
| `skill_talent_nomination`                                 | Skills on a nomination                                                 |
| `classification_talent_nomination_advancement`            | Classifications on a nomination                                        |
| `classification_talent_nomination_group_advancement`      | Advancement classifications on a group                                 |
| `classification_talent_nomination_group_lateral_movement` | Lateral movement classifications on a group                            |
| `community_development_program_talent_nomination`         | Development programs on a nomination                                   |
| `community_development_program_talent_nomination_event`   | Development programs on an event                                       |

No other table has a foreign key to these. A new nomination table without "nomination" in its name wouldn't be matched. To list what's matched on a given database:

```sql
select tablename from pg_tables where schemaname = 'public' and tablename like '%nomination%';
```

Takes effect on the next run, no restart needed. The log line at the start of each run shows which mode it used.

## Checking the nomination tables are empty

We can't decrypt a real export (only PSC can), so to check the exclusion, temporarily add a test key of our own to `GPG_RECIPIENTS`, run the export, then:

```sh
gpg --decrypt gctalent_db_YYYY_MM_DD.dump.gpg > /tmp/check.dump
createdb -T template0 export_check
pg_restore --no-owner -d export_check /tmp/check.dump
psql -d export_check -c "select count(*) from talent_nominations"   # expect 0
dropdb export_check && rm /tmp/check.dump
```

`-T template0` starts from an empty database. Our `template1` already has `unaccent` and the `english_unaccented` search config, so a plain `createdb` makes the restore fail on duplicates.

Remove the test key from `GPG_RECIPIENTS` afterwards.
