import { Bench } from "tinybench";
import { greet } from "../src/index.ts";

const bench = new Bench({ time: 100 });
bench.add("greet", () => {
  greet("npm");
});
await bench.run();
console.table(bench.table());
