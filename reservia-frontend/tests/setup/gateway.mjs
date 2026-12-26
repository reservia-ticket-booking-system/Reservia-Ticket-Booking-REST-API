import { createServer } from "node:http";
import { gateway } from "./settings.mjs";

const orders = new Map();
const paid = new Map();

function page(id) {
  const { success_url, fail_url, cancel_url } = orders.get(id);
  const buttons = [
    ["Pay", `/pay/${id}`],
    ["Pay, but the bank is slow", success_url],
    ["Fail", fail_url],
    ["Cancel", cancel_url],
  ];
  return `<title>Test bank</title>${buttons
    .map(
      ([name, action]) =>
        `<form method="post" action="${action}"><input type="hidden" name="val_id" value="val-${id}"><button>${name}</button></form>`,
    )
    .join("")}`;
}

function markPaid(id) {
  const { total_amount: amount } = orders.get(id);
  paid.set(id, {
    status: "VALID",
    tran_id: id,
    val_id: `val-${id}`,
    amount,
    currency_type: "BDT",
    risk_level: "0",
  });
}

async function readBody(request) {
  let text = "";
  for await (const part of request) text += part;
  return new URLSearchParams(text);
}

export function openGateway() {
  createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url, gateway);
    const body = await readBody(request);
    const id = pathname.split("/").at(-1);
    const json = (answer) => {
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(answer));
    };

    if (pathname === "/gwprocess/v4/api.php") {
      const order = Object.fromEntries(body);
      orders.set(order.tran_id, order);
      json({
        status: "SUCCESS",
        GatewayPageURL: `${gateway}/page/${order.tran_id}`,
      });
    } else if (pathname.startsWith("/page/")) {
      response.setHeader("Content-Type", "text/html");
      response.end(page(id));
    } else if (pathname.startsWith("/pay/")) {
      markPaid(id);
      response.writeHead(307, { Location: orders.get(id).success_url }).end();
    } else if (pathname === "/validator/api/validationserverAPI.php") {
      const number = searchParams.get("val_id").replace("val-", "");
      json(paid.get(number) ?? { status: "INVALID_TRANSACTION" });
    } else {
      const found = paid.get(searchParams.get("tran_id"));
      json({ APIConnect: "DONE", element: found ? [found] : [] });
    }
  }).listen(new URL(gateway).port, "127.0.0.1");
}
