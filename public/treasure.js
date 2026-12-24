// Treasure maps (HW-210): how close to the ✕ you need to stand to dig. Shared by server and client.
export const DIG_REACH = 5;
export const canDig = (self) => !!self.treasure && !self.instance && Math.hypot(self.treasure.x - self.x, self.treasure.z - self.z) <= DIG_REACH;
