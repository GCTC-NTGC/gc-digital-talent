# gctalent database export

Dump (weekly by default) of the prod `gctalent` database for the PSC data team. IMTD picks up the file and sends it over MSFT.

- Files are written to `/backups/gctalent-export` (set by `OUTPUT_DIR`), named `gctalent_db_YYYY_MM_DD.dump` ([`pg_dump` custom format](https://www.postgresql.org/docs/current/app-pgdump.html)) and are written as `.partial` first, then renamed when complete.
- Nomination tables go in empty (structure only) by default. See [Including or excluding nomination data](#including-or-excluding-nomination-data).
- `activity_log` is included because PSC needs it. Its `properties` column still holds nomination history for rows where `subject_type` is `App\Models\TalentNomination`, `App\Models\TalentNominationGroup` or `App\Models\TalentNominationEvent`. Not using those rows is covered by agreement with PSC.
- Files aren't encrypted. IMTD handles access to the folder, the transfer, and deleting each file afterwards.
- Before dumping, the script checks there's at least `MIN_FREE_GB` (default 2) free on the output disk. If not, it stops with an error and writes nothing.
- As a fallback, each run deletes any earlier export once the new one finishes, so there's never more than one file left in the folder. If a run fails, the previous file stays.
- PSC restores with:

  ```sh
  createdb -T template0 <their_db>
  pg_restore --no-owner -d <their_db> gctalent_db_YYYY_MM_DD.dump
  ```

## Files

| File                             | Goes to                                |
| -------------------------------- | -------------------------------------- |
| `gctalent-db-export.sh`          | `/usr/local/bin/gctalent-db-export.sh` |
| `gctalent-db-export.env.example` | `/etc/gctalent-db-export.env`          |
| `gctalent-db-export.service`     | `/etc/systemd/system/`                 |
| `gctalent-db-export.timer`       | `/etc/systemd/system/`                 |

## One-time setup on the database VM

Needs `postgresql-client` (same major version as the server or newer).

1. Install the files:

   ```sh
   sudo install -m 755 gctalent-db-export.sh /usr/local/bin/
   sudo install -m 640 -g postgres gctalent-db-export.env.example /etc/gctalent-db-export.env
   sudo install -m 644 gctalent-db-export.service gctalent-db-export.timer /etc/systemd/system/
   ```

2. Create the output folder. `/backups` is on its own disk, so the export can't fill the disk the live database uses. The subfolder keeps it apart from the manual backups:

   ```sh
   df -h /backups /var/lib    # should be different disks
   sudo install -d -m 750 -o postgres -g postgres /backups/gctalent-export
   ```

3. Check `/etc/gctalent-db-export.env`, including `INCLUDE_NOMINATION_DATA`.

4. Run it once by hand and check the output:

   ```sh
   sudo systemctl daemon-reload
   sudo systemctl start gctalent-db-export.service
   journalctl -u gctalent-db-export.service -n 20
   ls -l /backups/gctalent-export
   ```

5. Turn on the schedule:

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

To go back to the default, run `sudo systemctl revert gctalent-db-export.timer`. See [systemd.time](https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html#Calendar%20Events) for other formats.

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

After a run, on the database VM:

```sh
sudo -u postgres pg_restore -l /backups/gctalent-export/gctalent_db_YYYY_MM_DD.dump | grep "TABLE DATA" | grep -c nomination   # expect 0
```

Or restore it and count rows:

```sh
createdb -T template0 export_check
pg_restore --no-owner -d export_check /backups/gctalent-export/gctalent_db_YYYY_MM_DD.dump
psql -d export_check -c "select count(*) from talent_nominations"   # expect 0
dropdb export_check
```

`-T template0` starts from an empty database. Our `template1` already has `unaccent` and the `english_unaccented` search config, so a plain `createdb` makes the restore fail on duplicates.
