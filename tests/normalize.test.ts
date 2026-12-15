import { describe, expect, it } from "vitest";
import {
  compareArtists,
  extractTitleBase,
  normalizeTitle,
  sameVersionFlags,
} from "@/lib/top2000/normalize";

describe("extractTitleBase", () => {
  it("ignores remaster and edition annotations", () => {
    expect(extractTitleBase("Bohemian Rhapsody (2011 Remaster)")).toEqual({
      base: "Bohemian Rhapsody",
      flags: [],
    });
    expect(extractTitleBase("Africa (Albumversie)").flags).toEqual([]);
    expect(extractTitleBase("Stairway To Heaven - Remastered 2012").base).toBe(
      "Stairway To Heaven",
    );
    expect(extractTitleBase("Listen To Your Heart  (Albumversie)").base).toBe(
      "Listen To Your Heart",
    );
  });

  it("records meaningful performance versions", () => {
    expect(extractTitleBase("Another 45 Miles (Naked)")).toEqual({
      base: "Another 45 Miles",
      flags: ["acoustic"],
    });
    expect(extractTitleBase("Song - Live at Wembley")).toEqual({
      base: "Song",
      flags: ["live"],
    });
    expect(extractTitleBase("Song (Acoustic)")).toEqual({
      base: "Song",
      flags: ["acoustic"],
    });
    expect(extractTitleBase("Song (Tiësto Remix)").flags).toEqual(["remix"]);
  });

  it("keeps parenthetical text that is part of the real title", () => {
    expect(normalizeTitle("Slaap Lekker (Fantastig Toch)").key).toBe(
      "slaap lekker fantastig toch",
    );
    expect(normalizeTitle("(I've Had) The Time Of My Life").key).toBe(
      "ive had the time of my life",
    );
  });

  it("normalizes apostrophes, accents, articles and ampersands", () => {
    expect(normalizeTitle("Don't Look Back In Anger").key).toBe(
      "dont look back in anger",
    );
    expect(normalizeTitle("The Sound of Silence").key).toBe("sound of silence");
    expect(normalizeTitle("Rock & Roll").key).toBe("rock and roll");
    expect(normalizeTitle("Café del Mar").key).toBe("cafe del mar");
  });
});

describe("compareArtists", () => {
  it("accepts equivalent artist credits", () => {
    expect(compareArtists("The Goo Goo Dolls", "Goo Goo Dolls").score).toBeGreaterThanOrEqual(0.75);
    expect(compareArtists("Acda en De Munnik", "Acda & De Munnik").score).toBe(1);
    expect(compareArtists("Simon & Garfunkel", "Simon and Garfunkel").score).toBe(1);
    expect(compareArtists("Boudewijn de Groot", "Boudewijn De Groot").score).toBe(1);
  });

  it("accepts collaborations when the primary artist or full credit agrees", () => {
    expect(compareArtists("Queen & David Bowie", "Queen").score).toBeGreaterThanOrEqual(0.75);
    expect(compareArtists("Miss Montreal & Beste Zangers", "Miss Montreal").score).toBeGreaterThanOrEqual(0.75);
    expect(compareArtists("Avicii ft. Aloe Blacc", "Avicii").score).toBeGreaterThanOrEqual(0.75);
    expect(compareArtists("Mark Ronson ft. Bruno Mars", "Mark Ronson, Bruno Mars").score).toBe(1);
  });

  it("rejects unrelated artists with the same song title", () => {
    expect(compareArtists("The Cranberries", "Bad Wolves").score).toBe(0);
    expect(compareArtists("The Beatles", "Beatles Tribute Band").score).toBe(0);
    expect(compareArtists("Queen", "Queens of the Stone Age").score).toBe(0);
  });
});

describe("sameVersionFlags", () => {
  it("compares version flags independent of order", () => {
    expect(sameVersionFlags(["live"], ["live"])).toBe(true);
    expect(sameVersionFlags([], ["acoustic"])).toBe(false);
    expect(sameVersionFlags(["live", "remix"], ["remix", "live"])).toBe(true);
  });
});
