export function formatGreetingName(greetingName: string): string {
  return greetingName.replace(/\s+and\s+/gi, ' & ');
}

export function introLines(greetingName: string): string[] {
  return [
    formatGreetingName(greetingName),
    'You are invited',
    'to the wedding of',
    'Rosie & Joe',
    'Friday 13 August 2027',
  ];
}
