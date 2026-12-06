import { expectError, expectType } from "tsd";
import { greet } from "../dist/index.js";

expectType<string>(greet("npm"));
expectError(greet(123));
