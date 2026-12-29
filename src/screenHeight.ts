/** Layout uses the same snapshot as CSS. Focus and keyboard checks use the live viewport. */
export function screenHeight() {
  return parseFloat(document.documentElement.style.getPropertyValue("--screen-h")) || window.innerHeight;
}
