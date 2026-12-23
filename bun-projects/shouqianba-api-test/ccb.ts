import type { PayMessage, PayRequestVo, PayUrlDto } from "./shouqianba";
import { md5 } from "./utils";

type Type1 = {
  SUCCESS: string;
  PAYURL: string;
};

type Type2 = {
  SUCCESS: string;
  QRURL: string;
};

type OrderDto = {
  MERCHANTID: string;
  BRANCHID: string;
  POSID: string;
  ORDERID: string;
  ORDERDATE: string;
  ACCDATE: string;
  AMOUNT: string;
  STATUSCODE: string;
  STATUS: string;
  REFUND: string;
  SIGN: string;
};

type ApiResult = {
  DOCUMENT: {
    RETURN_CODE: string;
    RETURN_MSG: string;
    CURPAGE: string;
    PAGECOUNT: string;
    TOTAL: string;
    PAYAMOUNT: string;
    REFUNDAMOUNT: string;
    QUERYORDER: OrderDto;
  };
};

const bankURL = "https://ibsbjstar.ccb.com.cn/CCBIS/ccbMain";

export async function createOrder(vo: PayRequestVo): Promise<PayUrlDto> {
  const MERCHANTID = "105000080712132";
  const POSID = "106207557";
  const BRANCHID = "520000000";
  const ORDERID = vo.payMerTranNo;
  const PAYMENT = vo.totalAmount;
  const CURCODE = "01";
  const TXCODE = "530550";
  const REMARK1 = "";
  const REMARK2 = "";
  const RETURNTYPE = "3";
  const TIMEOUT = "";
  const PUB32TR2 = "8989ace4ee9afb04569cf01b020111";

  const param =
    "MERCHANTID=" +
    MERCHANTID +
    "&POSID=" +
    POSID +
    "&BRANCHID=" +
    BRANCHID +
    "&ORDERID=" +
    ORDERID +
    "&PAYMENT=" +
    PAYMENT +
    "&CURCODE=" +
    CURCODE +
    "&TXCODE=" +
    TXCODE +
    "&REMARK1=" +
    REMARK1 +
    "&REMARK2=" +
    REMARK2 +
    "&RETURNTYPE=" +
    RETURNTYPE +
    "&TIMEOUT=" +
    TIMEOUT +
    "&PUB=" +
    PUB32TR2;

  const payload = new URLSearchParams({
    CCB_IBSVersion: "V6",
    MERCHANTID: MERCHANTID,
    BRANCHID: BRANCHID,
    POSID: POSID,
    ORDERID: ORDERID,
    PAYMENT: PAYMENT,
    CURCODE: CURCODE,
    TXCODE: TXCODE,
    REMARK1: REMARK1,
    REMARK2: REMARK2,
    RETURNTYPE: RETURNTYPE,
    TIMEOUT: TIMEOUT,
    MAC: md5(param),
  });

  const resp = await fetch(bankURL, {
    method: "POST",
    body: payload,
  });

  const result = (await resp.json()) as Type1;
  if (result.SUCCESS !== "true") {
    throw new Error("err api1");
  }

  const resp2 = await fetch(result.PAYURL);
  const a = (await resp2.json()) as Type2;
  if (a.SUCCESS !== "true") {
    throw new Error("err api2");
  }

  const qr_url = decodeURIComponent(a.QRURL);
  return {
    payMerTranNo: ORDERID,
    displayCodeText: qr_url,
  };
}

export async function queryOrder(orderId: string): Promise<PayMessage> {
  const MERCHANTID = "105000080712132";
  const BRANCHID = "520000000";
  const POSID = "106207557";
  const ORDERDATE = "";
  const BEGORDERTIME = "";
  const ENDORDERTIME = "";
  const BEGORDERID = "";
  const ENDORDERID = "";
  const QUPWD = "Aa1818";
  const TXCODE = "410408";
  const SEL_TYPE = "3";
  const OPERATOR = "001";

  const TYPE = "0";
  const KIND = "1";
  const STATUS = "3";
  const ORDERID = orderId;
  const PAGE = "1";
  const CHANNEL = "";

  const param =
    "MERCHANTID=" +
    MERCHANTID +
    "&BRANCHID=" +
    BRANCHID +
    "&POSID=" +
    POSID +
    "&ORDERDATE=" +
    ORDERDATE +
    "&BEGORDERTIME=" +
    BEGORDERTIME +
    "&ENDORDERTIME=" +
    ENDORDERTIME +
    "&ORDERID=" +
    ORDERID +
    "&QUPWD=&TXCODE=" +
    TXCODE +
    "&TYPE=" +
    TYPE +
    "&KIND=" +
    KIND +
    "&STATUS=" +
    STATUS +
    "&SEL_TYPE=" +
    SEL_TYPE +
    "&PAGE=" +
    PAGE +
    "&OPERATOR=" +
    OPERATOR +
    "&CHANNEL=" +
    CHANNEL;

  const payload = new URLSearchParams({
    MERCHANTID: MERCHANTID,
    BRANCHID: BRANCHID,
    POSID: POSID,
    ORDERDATE: ORDERDATE,
    BEGORDERTIME: BEGORDERTIME,
    ENDORDERTIME: ENDORDERTIME,
    BEGORDERID: BEGORDERID,
    ENDORDERID: ENDORDERID,
    QUPWD: QUPWD,
    TXCODE: TXCODE,
    TYPE: TYPE,
    KIND: KIND,
    STATUS: STATUS,
    ORDERID: ORDERID,
    PAGE: PAGE,
    CHANNEL: CHANNEL,
    SEL_TYPE: SEL_TYPE,
    OPERATOR: OPERATOR,
    MAC: md5(param),
  });

  const resp = await fetch(bankURL, {
    method: "POST",
    body: payload,
  });

  const resultXml = await resp.text();
  const apiResult = Bun.XML.parse(resultXml.trim()) as ApiResult;

  const msg: PayMessage = {
    merTranNo: "",
    finalTime: "",
    tranState: "Unknown",
    totalAmount: "",
    buyerPayAmount: "",
  };

  if (apiResult.DOCUMENT.QUERYORDER?.STATUSCODE !== "1") {
    return msg;
  }

  const order = apiResult.DOCUMENT.QUERYORDER;

  msg.merTranNo = order.ORDERID;
  msg.tranState = "PAIED";
  msg.buyerPayAmount = msg.totalAmount = order.AMOUNT;
  return msg;
}
