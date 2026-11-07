import * as migration_20261106_095433_initial from "./20261106_095433_initial";
import * as migration_20261107_072331_audit_log_actor_snapshot from "./20261107_072331_audit_log_actor_snapshot";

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
];
