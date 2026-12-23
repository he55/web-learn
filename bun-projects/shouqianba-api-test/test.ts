import { createOrder } from "./ccb";

const result = await createOrder({
  payMerTranNo: "gzbdf_2026101238775578",
  totalAmount: "0.01",
});
console.log(result);
