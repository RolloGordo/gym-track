// Tokens del estilo elegido (referencia Refero): fondo vino, rojo para acción, rosa para texto secundario.
export const color = {
  vino: '#260212', // fondo de página
  burdeos: '#4f0423', // tarjetas y superficies
  burdeosOscuro: '#3a0219', // divisores
  borde: '#7a1a40', // contorno de pastillas inactivas
  rojo: '#e10600', // acción principal, estado activo, titulares
  rojoHover: '#ff2a1f',
  rosa: '#ffc7c6', // texto secundario, pastillas por defecto
  negro: '#000000', // barra de navegación, bordes finos
  blanco: '#ffffff',
} as const;

export const font = {
  ancha: 'ArchivoBlack_400Regular', // titulares anchos
  condensada: 'Anton_400Regular', // titulares condensados y números grandes
  texto: 'Archivo_400Regular',
  textoMedio: 'Archivo_500Medium',
  textoBold: 'Archivo_700Bold',
} as const;

export const radius = { tarjeta: 12, boton: 15, hoja: 24 } as const;
export const space = (n: number) => n * 4;
