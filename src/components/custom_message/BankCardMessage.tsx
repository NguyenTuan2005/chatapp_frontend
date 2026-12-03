import Card from "react-bootstrap/Card";
import Image from "react-bootstrap/Image";
import type {BankInfo} from "../../utils/BankCardDetector.ts";
import {MessageRow} from "./MessageRow.tsx";



export function BankCardMessage({bank, accountNumber,message}: BankInfo) {
    const qrUrl = `https://img.vietqr.io/image/${bank.bin}-${accountNumber}-qr_only.png`;

    if(!message)  return <>error message</>;

    return (

        <MessageRow isMine={message.isMine} createdAt={message.createdAt}>
            <Card bg="dark" text="white" className="border-0 rounded-3 mw-100" style={{width: 360}}>
                <Card.Body className="p-3">
                    <div className="fw-normal mb-5">Ngân hàng {bank.name}</div>
                    <div className="d-flex align-items-end justify-content-between gap-2">
                        <div>
                            <div className="fw-bold text-break">{accountNumber}</div>
                            <small className="text-white-50">Quét để chuyển khoản nhanh</small>
                        </div>
                        <Image
                            src={qrUrl}
                            alt={`Mã QR chuyển khoản ${bank.name} ${accountNumber}`}
                            width={104}
                            height={104}
                            className="bg-white rounded-2 p-1 flex-shrink-0"
                        />
                    </div>
                </Card.Body>
            </Card>

        </MessageRow>



    );
}