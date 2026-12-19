import SwaggerParser from "@apidevtools/swagger-parser";

const SPEC_PATH = "docs/openapi.yaml";

try {
  await SwaggerParser.validate(SPEC_PATH);
  console.log(`${SPEC_PATH} is valid OpenAPI`);
} catch (error) {
  console.error(`${SPEC_PATH} is not valid OpenAPI:`);
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
