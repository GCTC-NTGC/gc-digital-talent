# gctalent database export

Weekly encrypted dump of the prod `gctalent` database for the PSC data team. IMTD picks up the file and sends it over MSFT.

- The dump goes straight from `pg_dump` into `gpg`, so no unencrypted copy is written to disk.
- Files are named `gctalent_db_YYYY_MM_DD.dump.gpg` and are written as `.partial` first, then renamed when complete.
- Nomination tables go in empty (structure only). See `EXCLUDE_TABLE_DATA` in the env file.
- `activity_log` is included because PSC needs it. Its `properties` column still holds nomination history for rows where `subject_type` is `App\Models\TalentNomination`, `App\Models\TalentNominationGroup` or `App\Models\TalentNominationEvent`. Not using those rows is covered by agreement with PSC.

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

3. Import PSC's public key as the `postgres` user and confirm the fingerprint with PSC over a separate channel (phone or Teams):

   ```sh
   sudo -u postgres gpg --import psc-public-key.asc
   sudo -u postgres gpg --fingerprint
   ```

4. Put the full fingerprint in `GPG_RECIPIENTS` in `/etc/gctalent-db-export.env`.

5. Run it once by hand and check the output:

   ```sh
   sudo systemctl daemon-reload
   sudo systemctl start gctalent-db-export.service
   journalctl -u gctalent-db-export.service -n 20
   ls -l /var/lib/gctalent-export
   ```

6. Turn on the weekly schedule:

   ```sh
   sudo systemctl enable --now gctalent-db-export.timer
   systemctl list-timers gctalent-db-export.timer
   ```

## Changing the schedule

Defaults to Sundays at 02:00. To change it:

```sh
sudo systemctl edit gctalent-db-export.timer
```

```ini
[Timer]
OnCalendar=
OnCalendar=Wed *-*-* 03:00:00
```

The empty `OnCalendar=` clears the default. See [systemd.time](https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html#Calendar%20Events) for the format.

## Checking the nomination tables are empty

We can't decrypt a real export (only PSC can), so to check the exclusion, temporarily add a test key of our own to `GPG_RECIPIENTS`, run the export, then:

```sh
gpg --decrypt gctalent_db_YYYY_MM_DD.dump.gpg > /tmp/check.dump
createdb export_check
pg_restore --no-owner -d export_check /tmp/check.dump
psql -d export_check -c "select count(*) from talent_nominations"   # expect 0
dropdb export_check && rm /tmp/check.dump
```

Remove the test key from `GPG_RECIPIENTS` afterwards.
