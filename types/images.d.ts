// Lets TypeScript understand `import shot from "@/public/….webp"`. Next writes the
// same line into next-env.d.ts, but that file is not committed and CI checks types
// before it builds.
/// <reference types="next/image-types/global" />
