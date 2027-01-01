// 根据日出时刻，计算拍摄计划。
type Shot = {
  subject: string;
  offset: number;
  lens: string;
};

const shots: Shot[] = [
  { subject: "蓝调时刻", offset: -25, lens: "24 mm" },
  { subject: "山脊晨光", offset: 0, lens: "85 mm" },
  { subject: "湖面倒影", offset: 15, lens: "35 mm" },
];

function schedule(sunrise: string, plan: Shot[]) {
  const [hours, minutes] = sunrise.split(":").map(Number);
  const two = (n: number) => String(n).padStart(2, "0");

  return plan.map(({ subject, offset, lens }) => {
    const time = hours * 60 + minutes + offset;
    const start = two(Math.floor(time / 60)) + ":" + two(time % 60);
    return { start, subject, lens };
  });
}

const morning = schedule("06:18", shots);
console.table(morning);
