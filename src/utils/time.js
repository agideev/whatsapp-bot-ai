const TIMEZONE = 'Africa/Maputo';

export function getGreeting(date = new Date(), timezone = TIMEZONE) {
  const hour = Number(
    new Intl.DateTimeFormat('pt-PT', {
      timeZone: timezone,
      hour: 'numeric',
      hour12: false,
    }).format(date)
  );

  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 19) return 'Boa tarde';
  return 'Boa noite';
}
