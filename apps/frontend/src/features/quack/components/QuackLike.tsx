import { Heart } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { Quack } from "@/features/quack/api/quackSchemas"
import { useToggleLike } from "@/features/quack/hooks/useToggleLike"

export function QuackLike({ quack }: { quack: Quack }) {
  const { toggleLike, isPending, errorMessage } = useToggleLike()
  const isLiked = quack.likedByMe ?? false
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={isLiked ? "Unlike quack" : "Like quack"}
          aria-pressed={isLiked}
          disabled={isPending}
          onClick={() => toggleLike({ quackId: quack.id, isLiked: isLiked })}
          className={cn(isLiked ? "bg-accent text-foreground" : "text-muted-foreground")}
        >
          <Heart className={cn("size-4", isLiked && "fill-current")} />
        </Button>
        <span
          aria-label="Like count"
          className="text-sm tabular-nums"
        >
          {quack.likeCount ?? 0}
        </span>
      </div>
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
