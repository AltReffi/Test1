import { describe, expect, it } from "vitest";
import { draftFromSpeech, isConfirmation } from "./speech";

const players = ["Jakob", "Anna", "Mathias", "Carl"];
const say = (text: string) => draftFromSpeech(text, players);

describe("indtalt runde", () => {
  it("forstår en almindelig melding med tal eller ord", () => {
    expect(say("Jakob 9 vip med Anna, 10 stik.")).toMatchObject({ type: "trump", bidder: "Jakob", level: 9, pahaeng: "vip", partner: "Anna", tricks: 10 });
    expect(say("jakob ni vip med anna ti stik")).toMatchObject({ bidder: "Jakob", level: 9, partner: "Anna", tricks: 10 });
  });

  it("tåler dikteringens stavemåde af navne", () => {
    expect(say("Jacob otte med Matias otte")).toMatchObject({ bidder: "Jakob", partner: "Mathias", level: 8, tricks: 8 });
    expect(say("Karl syv gode selvmakker hjem")).toMatchObject({ bidder: "Carl", pahaeng: "gode", partner: "self", tricks: 7 });
  });

  it("forstår 1., 2. og 3. vip", () => {
    expect(say("Jakob 9 anden vip med Anna 9 stik")).toMatchObject({ level: 9, pahaeng: "vip", vips: 2, tricks: 9 });
    expect(say("Jakob 9, 3. vip med Anna 9 stik")).toMatchObject({ level: 9, vips: 3, tricks: 9 });
    expect(say("Jakob 9 vip med Anna 9 stik").vips).toBe(1);
  });

  it("forstår bet og overstik", () => {
    expect(say("Anna 10 med Carl to bet").tricks).toBe(8);
    expect(say("Anna 10 med Carl en bet").tricks).toBe(9);
    expect(say("Anna 8 med Carl et over").tricks).toBe(9);
  });

  it("lader det stå tomt, som ikke blev forstået", () => {
    expect(say("Jakob ni noget med nogen")).toMatchObject({ bidder: "Jakob", level: 9, partner: null, tricks: null });
  });

  it("forstår sol og alle pas", () => {
    expect(say("Anna ren sol væltet")).toMatchObject({ type: "sol", sols: { Anna: { kind: "renSol", success: false } } });
    expect(say("Carl bordlægger")).toMatchObject({ type: "sol", sols: { Carl: { kind: "bordlaegger", success: true } } });
    expect(say("Alle pas").type).toBe("pass");
  });

  it("genkender godkendelse", () => {
    expect(isConfirmation("Godkendt.")).toBe(true);
    expect(isConfirmation("Jakob 9")).toBe(false);
  });
});
