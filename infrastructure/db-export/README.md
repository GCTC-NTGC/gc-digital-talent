# gctalent database export

Dump (weekly by default) of the prod `gctalent` database for the PSC data team. IMTD picks up the file and sends it over MSFT.

- Files are written to `/backups/gctalent-export` (set by `OUTPUT_DIR`), named `gctalent_db_YYYY_MM_DD.dump` ([`pg_dump` custom format](https://www.postgresql.org/docs/current/app-pgdump.html)) and are written as `.partial` first, then renamed when complete.
- Files aren't encrypted. IMTD handles access to the folder, the transfer, and deleting each file afterwards.
- Before dumping, the script checks the output disk has room for another copy of the last export plus `MIN_FREE_GB` (default 2) spare, since the new file is written before the old one is deleted. If not, it stops with an error and writes nothing.
- It waits up to 5 minutes for the database to accept connections, so a run that fires right at boot doesn't fail.
- As a fallback, each run deletes any earlier export once the new one finishes, so there's never more than one file left in the folder. If a run fails, the previous file stays.
- PSC restores with:

  ```sh
  createdb -T template0 <their_db>
  pg_restore --no-owner -d <their_db> gctalent_db_YYYY_MM_DD.dump
  ```

  `-T template0` starts from an empty database. Our `template1` already has `unaccent` and the `english_unaccented` search config, so a plain `createdb` makes the restore fail on duplicates.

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

3. Check `/etc/gctalent-db-export.env`.

4. Run it once by hand and check the output. Use `systemctl start` (not `sudo` on the script), so it runs as `postgres`:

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

Defaults to weekly, Sundays at 02:00 Eastern (`America/Toronto`, whatever timezone the VM uses). The schedule lives in the systemd timer, not the env file. To change it:

```sh
sudo systemctl edit gctalent-db-export.timer
```

Paste one of these in the editor that opens:

| Frequency                            | Override                                        |
| ------------------------------------ | ----------------------------------------------- |
| Daily at 02:00                       | `OnCalendar=*-*-* 02:00:00 America/Toronto`     |
| Weekly, Sundays at 02:00 (default)   | `OnCalendar=Sun *-*-* 02:00:00 America/Toronto` |
| Every 2 weeks, 1st and 15th at 02:00 | `OnCalendar=*-*-01,15 02:00:00 America/Toronto` |
| Monthly, 1st at 02:00                | `OnCalendar=*-*-01 02:00:00 America/Toronto`    |

```ini
[Timer]
OnCalendar=
OnCalendar=*-*-01 02:00:00 America/Toronto
```

The empty `OnCalendar=` clears the default. Then check the next run time:

```sh
systemctl list-timers gctalent-db-export.timer
```

To go back to the default, run `sudo systemctl revert gctalent-db-export.timer`. See [systemd.time](https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html#Calendar%20Events) for other formats.
