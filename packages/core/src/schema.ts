// keep this but don't make the core depend on zod
// import * as z from "zod";

// /**
//  * builder function for the envelope schema.
//  * @param payload - The payload schema.
//  * @returns The envelope schema.
//  */
// export const zEnvelope = <K = unknown>(payload: z.ZodType<K>) =>
//   z.object({
//     v: z.number().int().positive(),
//     type: z.string(),
//     payload,
//     ts: z.number().int().positive(),
//     source: z.string().optional(),
//   });

// /**
//  * The key type of the envelope.
//  */
// export type IEnvelope<K = unknown> = z.infer<ReturnType<typeof zEnvelope<K>>>;

export const ENVELOPE_VERSION = 1;

/**
 * The key type of the envelope.
 */
export interface Envelope<K = unknown> {
  v: number;
  type: string;
  payload: K;
  ts: number;
  source: string;
}
