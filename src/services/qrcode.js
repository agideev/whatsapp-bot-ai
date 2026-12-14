import QRCode from 'qrcode';

export async function handleQr(qr) {
  console.log('A gerar QR Code quadrado...');

  try {
    await QRCode.toFile('./whatsapp-qr.png', qr, {
      type: 'png',
      width: 500,
      margin: 4,
      errorCorrectionLevel: 'M',
    });

    console.log('✅ QR Code criado: whatsapp-qr.png');
    console.log('Abre a imagem para digitalizar.');
  } catch (error) {
    console.error('Erro ao gerar QR Code:', error);
  }
}
