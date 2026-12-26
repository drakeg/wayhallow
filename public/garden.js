// The camp garden (HW-253): four beds each, tended by Posy Underhill. Shared by the server and client.
export const GARDEN = { beds: 4, time: 6 * 3600000 };
// What a bed gives: a skilled herbalist gets more out of the ground.
export const gardenYield = (skill) => 4 + Math.floor(skill / 50);
