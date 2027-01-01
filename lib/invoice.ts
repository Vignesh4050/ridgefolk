import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { day } from "./pricing";
export async function invoice(o: any) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595, 842]),
    y = 778;
  function print(text: string, size = 11, heavy = false) {
    const face = heavy ? bold : font;
    let line = "";
    for (const ch of text.replace(/[^\x20-\x7e]/g, " ")) {
      if (face.widthOfTextAtSize(line + ch, size) > 486) {
        draw(line);
        line = "";
      }
      line += ch;
    }
    draw(line);
    function draw(str: string) {
      if (y < 55) {
        page = doc.addPage([595, 842]);
        y = 778;
      }
      page.drawText(str, {
        x: 52,
        y,
        font: face,
        size,
        color: rgb(0.08, 0.19, 0.16),
      });
      y -= size + 9;
    }
  }
  const price = (n: number) => "INR " + (n / 100).toFixed(2);
  print("RIDGEFOLK", 22, true);
  print(
    "DEMONSTRATION INVOICE  /  NO REAL PAYMENT  /  NOT A TAX DOCUMENT",
    10,
    true,
  );
  print(day(o.created) + "  /  " + o.id);
  print("Simulation status: " + o.state + "    Delivery: " + o.shipping);
  print(
    [
      o.address.recipient,
      o.address.street,
      o.address.city,
      o.address.state,
      o.address.pin,
    ].join(", "),
  );
  y -= 20;
  for (const i of o.items)
    print(
      i.title + "   x " + i.qty + "   /   " + price(i.price * i.qty),
      12,
      true,
    );
  y -= 18;
  print("Merchandise    " + price(o.subtotal));
  print("Discount    -" + price(o.discount));
  print("Delivery    " + price(o.freight));
  print("Illustrative tax    " + price(o.tax));
  print("Order total    " + price(o.total), 16, true);
  return new Uint8Array(await doc.save());
}
