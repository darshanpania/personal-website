import { previews } from "./previews";
import { onRoom } from "./stage";

onRoom("projects", (stage) => previews(stage, { tour: true }));
