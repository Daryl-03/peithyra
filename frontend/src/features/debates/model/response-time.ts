export function responseTimeLabel(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    const label = `${minutes} minute${minutes > 1 ? "s" : ""}`;
    return rest ? `${label} et ${rest} seconde${rest > 1 ? "s" : ""}` : label;
}
