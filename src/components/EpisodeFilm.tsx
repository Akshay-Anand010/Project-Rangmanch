"use client";

import { useRef, useState } from "react";

export function EpisodeFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    const v = ref.current;
    if (!v) {
      setError("वीडियो नहीं मिला।");
      return;
    }
    try {
      v.muted = false;
      v.defaultMuted = false;
      v.volume = 1;
      await v.play();
      setPlaying(true);
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "blocked";
      setError(`आवाज़ नहीं चली (${msg})। चलाएँ फिर दबाएँ।`);
    }
  }

  return (
    <div className="relative h-full min-h-[620px] w-full overflow-hidden bg-black text-[#f4efe6] font-devanagari">
      <video
        ref={ref}
        data-testid="episode-film"
        src="/episode-1-full.mp4"
        poster="/newsroom-still.png"
        controls
        playsInline
        preload="auto"
        className="absolute inset-0 h-full w-full object-contain bg-black"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {!playing && (
        <button
          type="button"
          data-testid="watch-start"
          onClick={() => void start()}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/55"
        >
          <img src="/newsroom-still.png" alt="" className="absolute inset-0 h-full w-full object-contain opacity-90" />
          <span className="relative z-10 text-4xl sm:text-5xl font-semibold">पूरी कड़ी चलाएँ</span>
          <span className="relative z-10 mt-3 max-w-md text-center text-sm sm:text-base opacity-90 px-4">
            कड़ी 01 · अवध, पूर्वांचल, ब्रज की बोलचाल · आवाज़ यहीं से चालू होती है। एआई-निर्मित टिप्पणी। कोई डीपफेक नहीं।
          </span>
        </button>
      )}
      {error && (
        <p className="absolute bottom-16 inset-x-0 text-center text-[#fca5a5] z-20">{error}</p>
      )}
    </div>
  );
}
