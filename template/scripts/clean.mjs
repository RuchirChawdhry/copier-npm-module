import { rmSync } from "node:fs";

for (const path of ["dist", "coverage", ".artifacts"]) {
  rmSync(path, { recursive: true, force: true });
}
