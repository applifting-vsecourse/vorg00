import { z } from "zod"

export const quackMoodSchema = z.enum(["happy", "sad", "angry", "silly"])
export type QuackMood = z.infer<typeof quackMoodSchema>

export const pollSchema = z.object({
  options: z.array(z.object({ id: z.string(), label: z.string(), count: z.number().nullable() })),
  selectedOptionId: z.string().nullable(),
  totalVotes: z.number().nullable(),
})
export type Poll = z.infer<typeof pollSchema>

// Per the Applifting frontend playbook: validate every server payload with zod
// and infer types from the schema rather than auto-generating them.
export const quackUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string(),
})

export const quackSchema = z.object({
  id: z.string(),
  text: z.string().nullable(),
  parentId: z.string().nullable(),
  deleted: z.boolean(),
  replyCount: z.number().int().nonnegative(),
  likeCount: z.number().int().nonnegative().optional(),
  likedByMe: z.boolean().optional(),
  canReply: z.boolean(),
  canDelete: z.boolean(),
  mood: quackMoodSchema.nullish(),
  poll: pollSchema.nullish(),
  userId: z.string().nullable(),
  createdAt: z.coerce.date().nullable(),
  user: quackUserSchema.nullable(),
})

export const quacksSchema = z.array(quackSchema)

export type Quack = z.infer<typeof quackSchema>

export const likeStateSchema = z.object({
  likeCount: z.number().int().nonnegative(),
  likedByMe: z.boolean(),
})
export type LikeState = z.infer<typeof likeStateSchema>
