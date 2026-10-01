export type BackPanelMount = "inset" | "overlay" | "grooved";

/** Space occupied inside the body by a fitted or grooved back. */
export function backDepthDeduction(backThickness:number){return backThickness<=.45?0:backThickness;}

/**
 * Calculates the physical back-panel cut from the finished cabinet body.
 * - 18 mm: fitted between the four body panels.
 * - 4 mm: fixed over the full outside of the body.
 * - 8 mm: fitted in 9 mm side grooves; height follows the workshop allowance.
 */
export function backPanelDimensions(
  bodyHeight: number,
  width: number,
  bodyThickness: number,
  backThickness: number,
) {
  if (backThickness <= 0.45)
    return {
      mount: "overlay" as BackPanelMount,
      h: bodyHeight,
      w: width,
      note: "Dıştan çakma · gövde dış ölçüsü",
    };
  if (backThickness < 1.5)
    return {
      mount: "grooved" as BackPanelMount,
      h: bodyHeight - 2 * bodyThickness + 0.8,
      w: width - 2 * (bodyThickness - 0.9),
      note: "9 mm kanallı · 8 mm çalışma payı",
    };
  return {
    mount: "inset" as BackPanelMount,
    h: bodyHeight - 2 * bodyThickness,
    w: width - 2 * bodyThickness,
    note: "Gövde arasına geçme",
  };
}
