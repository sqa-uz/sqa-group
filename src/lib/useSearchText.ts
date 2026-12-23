"use client";

import { useState } from "react";

/**
 * Text of a search field and the query to search for. While an input method is still composing
 * a word (Chinese is typed as "cizhuan" and then becomes 瓷砖), the query waits for the result.
 */
export function useSearchText(initial = "") {
  const [text, setText] = useState(initial);
  const [query, setQuery] = useState(initial);

  return {
    query,
    fill: (value: string) => {
      setText(value);
      setQuery(value);
    },
    field: {
      value: text,
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        setText(e.target.value);
        if (!(e.nativeEvent as InputEvent).isComposing) setQuery(e.target.value);
      },
      onCompositionEnd: (e: React.CompositionEvent<HTMLInputElement>) => setQuery(e.currentTarget.value),
    },
  };
}
