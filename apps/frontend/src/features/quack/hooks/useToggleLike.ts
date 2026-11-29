import { useRef, useState } from "react"
import { useMutation, type InfiniteData } from "@tanstack/react-query"

import { queryClient } from "@/config/react-query"
import { HTTPError } from "@/lib/api-client"

import { quackKeys } from "@/features/quack/api/quackKeys"
import type { Quack } from "@/features/quack/api/quackSchemas"
import { likeQuack, unlikeQuack } from "@/features/quack/api/updateLike"

type ToggleLikeInput = {
  quackId: string
  isLiked: boolean
}

function formatLikeError(error: unknown): string {
  if (error instanceof HTTPError && error.response.status === 404) {
    if (/no longer available|deleted|not found/i.test(error.message)) {
      return error.message
    }
    return "This quack is no longer available."
  }
  if (error instanceof Error && /like|try again|retry/i.test(error.message)) {
    return error.message
  }
  return "Unable to update like. Please try again."
}

export function useToggleLike() {
  const pendingRef = useRef(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation(
    {
      mutationFn: ({ quackId, isLiked }: ToggleLikeInput) =>
        isLiked ? unlikeQuack(quackId) : likeQuack(quackId),
      onSuccess: async (state, { quackId }) => {
        setErrorMessage(null)
        const update = (item: Quack): Quack => (item.id === quackId ? { ...item, ...state } : item)
        queryClient.setQueriesData<Quack[]>({ queryKey: quackKeys.lists() }, (current) =>
          current?.map((item) =>
            item.id === quackId
              ? { ...item, likeCount: state.likeCount, likedByMe: state.likedByMe }
              : item,
          ),
        )
        queryClient.setQueryData<Quack>(quackKeys.detail(quackId), (current) =>
          current ? update(current) : current,
        )
        queryClient.setQueriesData<InfiniteData<{ items: Quack[]; nextCursor: string | null }>>(
          { queryKey: ["quacks", "replies"] },
          (current) =>
            current
              ? {
                  ...current,
                  pages: current.pages.map((page) => ({ ...page, items: page.items.map(update) })),
                }
              : current,
        )
        await queryClient.invalidateQueries({ queryKey: quackKeys.all() })
      },
      onError: (error) => {
        setErrorMessage(formatLikeError(error))
      },
      onSettled: () => {
        pendingRef.current = false
      },
    },
    queryClient,
  )

  const toggleLike = (input: ToggleLikeInput) => {
    if (pendingRef.current || mutation.isPending) return
    pendingRef.current = true
    setErrorMessage(null)
    mutation.mutate(input)
  }

  return {
    toggleLike,
    isPending: mutation.isPending,
    errorMessage,
  }
}
