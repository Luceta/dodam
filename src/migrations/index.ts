import * as migration_20261106_095433_initial from "./20261106_095433_initial";
import * as migration_20261107_072331_audit_log_actor_snapshot from "./20261107_072331_audit_log_actor_snapshot";
import * as migration_20261114_030418_content_collections from "./20261114_030418_content_collections";
import * as migration_20261114_031606_media_storage from "./20261114_031606_media_storage";
import * as migration_20261114_085036_intake_schedule from "./20261114_085036_intake_schedule";
import * as migration_20261114_090820_intake_reply from "./20261114_090820_intake_reply";
import * as migration_20261114_132807_audit_actions from "./20261114_132807_audit_actions";
import * as migration_20261114_162223_treatment_programs from "./20261114_162223_treatment_programs";
import * as migration_20261116_071035_intake_search_hashes from "./20261116_071035_intake_search_hashes";
import * as migration_20261116_083136_intake_delete from "./20261116_083136_intake_delete";
import * as migration_20261215_095216_home_hero from "./20261215_095216_home_hero";
import * as migration_20261215_135442_afternoon_only from "./20261215_135442_afternoon_only";
import * as migration_20261222_150043_room_intake_closed from "./20261222_150043_room_intake_closed";
import * as migration_20261223_095857_facility_zones from "./20261223_095857_facility_zones";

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
    up: migration_20261114_030418_content_collections.up,
    down: migration_20261114_030418_content_collections.down,
    name: "20261114_030418_content_collections",
  },
  {
    up: migration_20261114_031606_media_storage.up,
    down: migration_20261114_031606_media_storage.down,
    name: "20261114_031606_media_storage",
  },
  {
    up: migration_20261114_085036_intake_schedule.up,
    down: migration_20261114_085036_intake_schedule.down,
    name: "20261114_085036_intake_schedule",
  },
  {
    up: migration_20261114_090820_intake_reply.up,
    down: migration_20261114_090820_intake_reply.down,
    name: "20261114_090820_intake_reply",
  },
  {
    up: migration_20261114_132807_audit_actions.up,
    down: migration_20261114_132807_audit_actions.down,
    name: "20261114_132807_audit_actions",
  },
  {
    up: migration_20261114_162223_treatment_programs.up,
    down: migration_20261114_162223_treatment_programs.down,
    name: "20261114_162223_treatment_programs",
  },
  {
    up: migration_20261116_071035_intake_search_hashes.up,
    down: migration_20261116_071035_intake_search_hashes.down,
    name: "20261116_071035_intake_search_hashes",
  },
  {
    up: migration_20261116_083136_intake_delete.up,
    down: migration_20261116_083136_intake_delete.down,
    name: "20261116_083136_intake_delete",
  },
  {
    up: migration_20261215_095216_home_hero.up,
    down: migration_20261215_095216_home_hero.down,
    name: "20261215_095216_home_hero",
  },
  {
    up: migration_20261215_135442_afternoon_only.up,
    down: migration_20261215_135442_afternoon_only.down,
    name: "20261215_135442_afternoon_only",
  },
  {
    up: migration_20261222_150043_room_intake_closed.up,
    down: migration_20261222_150043_room_intake_closed.down,
    name: "20261222_150043_room_intake_closed",
  },
  {
    up: migration_20261223_095857_facility_zones.up,
    down: migration_20261223_095857_facility_zones.down,
    name: "20261223_095857_facility_zones",
  },
];
