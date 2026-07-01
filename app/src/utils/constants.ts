const requiredEnvVars = ['NEXT_PUBLIC_COLLECTION_MINT', 'NEXTAUTH_SECRET', 'NEXTAUTH_URL'] as const;

function validateEnv() {
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      throw new Error(`Missing required environment variable: ${envVar}`);
    }
  }
}

validateEnv();

export const PROGRAM_ID = process.env.NEXT_PUBLIC_PROGRAM_ID || "GzRHyTvHSCUtV3bG428B1xkig2X4grAddVRzK3BRpuhG";