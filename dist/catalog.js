const categories = [
  {id:'gpu', title:'Card đồ họa', short:'GPU', aliases:'VGA card man hinh graphics card'},
  {id:'cpu', title:'Bộ vi xử lý', short:'CPU', aliases:'chip processor'},
  {id:'ram', title:'Bộ nhớ RAM', short:'RAM', aliases:'memory bo nho trong'},
  {id:'ssd', title:'Ổ cứng SSD', short:'SSD', aliases:'o cung the ran solid state drive'},
  {id:'hdd', title:'Ổ cứng HDD', short:'HDD', aliases:'hard disk drive o cung co'},
  {id:'board', title:'Bo mạch chủ', short:'Mainboard', aliases:'main motherboard'}
];
const products = [
  {id:'ventus', category:'gpu', brand:'MSI', name:'GeForce RTX 5070 Ventus 3X OC', image:'gpu', price:18990000, sku:'RTX 5070 12G VENTUS 3X OC', tags:['12GB GDDR7','PCIe 5.0'], specs:{'Bộ nhớ đồ họa':'12GB GDDR7','Bus bộ nhớ':'192-bit','Giao tiếp':'PCIe 5.0 x16','Kiến trúc':'NVIDIA Blackwell','Công nghệ':'DLSS 4'}},
  {id:'vengeance', category:'ram', brand:'Corsair', name:'Vengeance DDR5 32GB', image:'ram', price:2790000, sku:'CMK32GX5M2B6000C36', tags:['2 × 16GB','6000 MT/s'], specs:{'Dung lượng':'32GB (2 × 16GB)','Chuẩn bộ nhớ':'DDR5 UDIMM','Tốc độ':'6000 MT/s','Độ trễ':'CL36','Cấu hình ép xung':'Intel XMP 3.0'}},
  {id:'990pro', category:'ssd', brand:'Samsung', name:'990 PRO NVMe 1TB', image:'ssd', price:2590000, sku:'MZ-V9P1T0BW', tags:['1TB','PCIe 4.0'], specs:{'Dung lượng':'1TB','Giao tiếp':'PCIe 4.0 x4 NVMe','Kích thước':'M.2 2280','Đọc tuần tự':'7450 MB/s','Ghi tuần tự':'6900 MB/s'}},
  {id:'ryzen7', category:'cpu', brand:'AMD', name:'Ryzen 7 7800X3D', image:'cpu', price:9490000, sku:'100-100000910WOF', tags:['8 nhân / 16 luồng','AM5'], specs:{'Số nhân':'8 nhân','Số luồng':'16 luồng','Socket':'AM5','Xung tối đa':'5.0 GHz','Bộ nhớ đệm L3':'96MB','Kiến trúc':'Zen 4'}},
  {id:'barracuda', category:'hdd', brand:'Seagate', name:'BarraCuda Compute 2TB', image:'hdd', price:1490000, sku:'ST2000DM008', tags:['2TB','7200 RPM'], specs:{'Dung lượng':'2TB','Tốc độ quay':'7200 RPM','Giao tiếp':'SATA III 6 Gb/s','Bộ nhớ đệm':'256MB','Kích thước':'3.5 inch'}},
  {id:'b650', category:'board', brand:'ASRock', name:'B650M Pro RS', image:'board', price:3890000, sku:'B650M PRO RS', tags:['AMD B650','DDR5'], specs:{'Chipset':'AMD B650','Socket':'AM5','Chuẩn bộ nhớ':'DDR5','Khe RAM':'4 DIMM','Kích thước':'Micro ATX (mATX)'}},
  {id:'fury', category:'ram', brand:'Kingston', name:'FURY Beast DDR5 16GB', image:'kc', price:1290000, sku:'KF556C40BB-16', tags:['1 × 16GB','5600 MT/s'], specs:{'Dung lượng':'16GB (1 × 16GB)','Chuẩn bộ nhớ':'DDR5 UDIMM','Tốc độ':'5600 MT/s','Độ trễ':'CL40','Cấu hình ép xung':'Intel XMP 3.0'}},
  {id:'i5', category:'cpu', brand:'Intel', name:'Core i5-14400F', image:'intel', price:4690000, sku:'BX8071514400F', tags:['10 nhân / 16 luồng','LGA1700'], specs:{'Số nhân':'10 nhân (6P + 4E)','Số luồng':'16 luồng','Socket':'LGA1700','Xung tối đa':'4.7 GHz','Bộ nhớ đệm':'20MB Intel Smart Cache'}}
];
const collections = [
  {id:'ventus',label:'NVIDIA BLACKWELL',title:'GeForce RTX 5070',text:'Đồ họa thế hệ mới với 12GB GDDR7 và sức mạnh của công nghệ NVIDIA DLSS 4.'},
  {id:'vengeance',label:'CORSAIR VENGEANCE',title:'Vengeance DDR5',text:'Bộ đôi RAM 32GB với tốc độ 6000 MT/s, sẵn sàng cho những tác vụ đa nhiệm.'},
  {id:'990pro',label:'SAMSUNG NVMe',title:'Samsung 990 PRO',text:'Ổ SSD PCIe 4.0 với tốc độ đọc tuần tự đến 7450 MB/s trong thiết kế M.2 nhỏ gọn.'}
];
