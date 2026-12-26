/**
 * Key bindings as an `aria-keyshortcuts` value, which has its own key names and no `Mod`:
 * `["Mod+F"]` is `"Control+F Meta+F"`, since both keys match. Undefined without a binding.
 */
export function toAriaKeyShortcuts(bindings: readonly string[]): string | undefined {
  const shortcuts = bindings.flatMap((binding) => {
    const named = binding.replace(/\bCtrl\b/iu, "Control");
    return /\bMod\b/iu.test(named)
      ? ["Control", "Meta"].map((modifier) => named.replace(/\bMod\b/iu, modifier))
      : [named];
  });
  return shortcuts.join(" ") || undefined;
}
