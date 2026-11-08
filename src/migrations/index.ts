import * as migration_20261106_095433_initial from "./20261106_095433_initial";
import * as migration_20261107_072331_audit_log_actor_snapshot from "./20261107_072331_audit_log_actor_snapshot";
import * as migration_20261108_003617_site_settings from "./20261108_003617_site_settings";

export const migrations = [
  {
    up: migration_20261106_095433_initial.up,
    down: migration_20261106_095433_initial.down,
    name: "20261106_095433_initial",
  },
  {
    up: migration_20261107_072331_audit_log_actor_snapshot.up,
    down: migration_20261107_072331_audit_log_actor_snapshot.down,
    name: "20261107_072331_audit_log_actor_snapshot",
  },
  {
    up: migration_20261108_003617_site_settings.up,
    down: migration_20261108_003617_site_settings.down,
    name: "20261108_003617_site_settings",
  },
];
