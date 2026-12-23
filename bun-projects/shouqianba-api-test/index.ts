import * as shouqianba from "./shouqianba";
import * as ccb from "./ccb";
import { log } from "./utils";
import amqp from "amqp-connection-manager";

declare module "bun" {
  interface Env {
    RABBITMQ_URL: string;
  }
}

async function main() {
  const connection = amqp.connect(process.env.RABBITMQ_URL);
  const channel = connection.createChannel();

  const set: Set<string> = new Set();

  async function publishMessage(msg: shouqianba.PayMessage) {
    const result = await channel.publish(
      "exchange.jx",
      "",
      Buffer.from(JSON.stringify(msg)),
      {
        persistent: true,
        priority: 0,
        contentEncoding: "UTF-8",
        contentType: "application/json",
        headers: {
          __TypeId__: "com.example.payservice.dto.PayMessage",
        },
        timeout: 20_000,
      },
    );
    console.log(" [x] Sent message", result);
  }

  const server = Bun.serve({
    routes: {
      "/bocom-pay/request": async (req) => {
        const vo = (await req.json()) as shouqianba.PayRequestVo;

        let result: shouqianba.PayUrlDto;
        if (vo.payMerTranNo.startsWith("GYQZFS")) {
          result = await shouqianba.createOrder(vo);
        } else {
          result = await ccb.createOrder(vo);
        }

        log("request:", result);

        return Response.json(result);
      },
      "/bocom-pay/check": async (req) => {
        const searchParams = new URL(req.url).searchParams;
        const orderId = searchParams.get("payMerTranNo");
        if (!orderId) {
          return new Response("payMerTranNo is required", { status: 500 });
        }

        let msg: shouqianba.PayMessage;
        if (orderId.startsWith("GYQZFS")) {
          msg = await shouqianba.queryOrder(orderId);
        } else {
          msg = await ccb.queryOrder(orderId);
        }

        log("check:", msg);

        return Response.json(msg);
      },
      "/bocom-pay/msg-notify": async (req) => {
        const data = (await req.json()) as shouqianba.OrderDetail;
        const msg = shouqianba.toMessage(data);

        if (set.has(msg.merTranNo)) {
          return Response.json("success");
        }

        set.add(msg.merTranNo);
        log("msg-notify:", msg);

        await publishMessage(msg);

        return Response.json("success");
      },
      "/ccb-pay/msg-notify": async (req) => {
        const params = new URL(req.url).searchParams;

        const msg: shouqianba.PayMessage = {
          merTranNo: params.get("ORDERID")!,
          finalTime: "",
          tranState: "PAIED",
          totalAmount: params.get("PAYMENT")!,
          buyerPayAmount: "",
        };
        msg.buyerPayAmount = msg.totalAmount;

        log("msg-notify:", msg);

        await publishMessage(msg);

        return Response.json("success");
      },
    },
    fetch(req, server) {
      return new Response("Not Found", { status: 404 });
    },
  });

  console.log(`Server running at ${server.url}`);
}

main();
