import { QRCodeSVG } from 'qrcode.react'

export default function QRPanel({ url, phones }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-auto">
      <div className="grid size-60 shrink-0 place-items-center rounded-lg bg-white text-black">
        {url ? <QRCodeSVG value={url} size={208} title="QR code for Expo Go" /> : 'Making your code…'}
      </div>

      <ol className="list-decimal space-y-2 pl-5">
        <li>Install <b>Expo Go</b> on your phone.</li>
        <li><b>iPhone:</b> scan with the Camera app.<br /><b>Android:</b> scan inside Expo Go.</li>
        <li>Keep this page open. Your changes show up on the phone.</li>
      </ol>

      <p role="status" className="font-bold">
        {phones.length > 0 ? `Connected: ${phones.map((phone) => phone.name).join(', ')}` : 'No phone connected yet'}
      </p>
    </div>
  )
}