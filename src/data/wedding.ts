export const wedding = {
  couple: 'Rosie & Joe',
  date: 'Friday, August 13th, 2027',
  dateISO: '2027-08-13',
  venue: 'Conyngham Arms Hotel',
  venueLocation: 'Slane, Co. Meath',
  venueAddress: 'Main Street, Slane, Co. Meath, C15 A272',
  venueCoordinates: { lat: 53.70884, lng: -6.54457 },
  rsvpDeadline: 'May 31st, 2027',
} as const;

export const faqs = [
  {
    question: 'What is the RSVP deadline?',
    answer:
      'Please respond by May 31st, 2027 so we can finalise numbers with the venue. You can RSVP right here on the site.',
  },
  {
    question: 'What is the dress code?',
    answer: 'Semi-formal / Cocktail attire. We want you to feel comfortable and ready to dance!',
  },
  {
    question: 'Are children invited?',
    answer:
      'Although we love your little ones, our wedding will be an adults-only event so everyone can relax and celebrate.',
  },
  {
    question: 'Can I bring a plus one?',
    answer:
      'Due to capacity restrictions at the venue, we can only accommodate guests formally listed on your invitation.',
  },
  {
    question: 'What is your registry / gift policy?',
    answer:
      'Your presence at our wedding is the greatest gift of all! If you wish to honour us with a gift, a cash contribution towards our honeymoon pool would be warmly appreciated.',
  },
] as const;

export const mealOptions = [
  {
    value: 'Beef',
    label: '12 Hour Braised Beef Steak, Mash Potato, Braising Juices',
  },
  {
    value: 'Chicken',
    label: 'Thyme Roast Chicken Breast, Fondant Potatoes, Wild Mushroom Sauce',
  },
  { value: 'Vegetarian', label: 'Vegetarian Option' },
] as const;
