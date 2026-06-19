const http = require('http');

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { resolve(data); }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  console.log('=== 测试：多件礼服预约取消后全部释放 ===\n');

  // 1. 找陈雨桐的预约
  console.log('1. 查找陈雨桐的预约...');
  const aptsResp = await request('GET', '/api/schedule/appointments?pageSize=100');
  const apts = aptsResp.data?.list || aptsResp.data || [];
  const chen = apts.find(a => a.customer?.brideName?.includes('陈雨桐'));
  if (!chen) {
    console.log('❌ 未找到陈雨桐的预约');
    // 也看看有哪些预约
    console.log('现有预约新娘名:', apts.map(a => a.customer?.brideName).slice(0, 5));
    return;
  }
  console.log(`   找到预约: ${chen.orderNo} 状态: ${chen.status}`);
  console.log(`   礼服件数: ${chen.dressItems?.length || 0}`);
  console.log(`   礼服列表:`);
  (chen.dressItems || []).forEach(d => {
    console.log(`     - ${d.style} ${d.size} (itemId: ${d.itemId}, rfid: ${d.rfid})`);
  });
  console.log(`   occupancyIds: ${chen.occupancyIds || [chen.occupancyId]}`);

  // 2. 查相关占用
  console.log('\n2. 查找相关占用块...');
  const occResp = await request('GET', '/api/occupancy?pageSize=100');
  const occList = occResp.data?.list || occResp.data || [];
  const relatedOcc = occList.filter(o => o.orderIds?.includes(chen.id));
  console.log(`   找到 ${relatedOcc.length} 个相关占用块:`);
  relatedOcc.forEach(o => {
    console.log(`     - ${o.id} | itemId: ${o.itemId} | status: ${o.status} | ${o.startTime?.slice(5, 10)} ~ ${o.endTime?.slice(5, 10)}`);
  });
  const activeOccBefore = relatedOcc.filter(o => o.status === 'active');
  console.log(`   其中 active 状态: ${activeOccBefore.length}`);

  // 3. 查批次单品状态
  console.log('\n3. 查找批次单品状态（取消前）...');
  const batchesResp = await request('GET', '/api/batches?pageSize=100');
  const batches = batchesResp.data?.list || batchesResp.data || [];
  const itemsStatusBefore = [];
  (chen.dressItems || []).forEach(d => {
    for (const b of batches) {
      const bi = b.items?.find(i => i.itemId === d.itemId);
      if (bi) {
        itemsStatusBefore.push({ itemId: d.itemId, rfid: d.rfid, batchId: b.id, status: bi.status });
        break;
      }
    }
  });
  console.log(`   找到 ${itemsStatusBefore.length} 件单品状态:`);
  itemsStatusBefore.forEach(i => console.log(`     - ${i.rfid}: ${i.status}`));

  // 4. 取消预约
  console.log('\n4. 调用取消预约API...');
  const cancelResp = await request('PUT', `/api/schedule/appointments/${chen.id}/cancel`, { reason: '测试-多件释放验证' });
  console.log(`   响应: code=${cancelResp.code}, message=${cancelResp.message}`);
  if (cancelResp.code !== 0 && cancelResp.code !== 200) {
    console.log('❌ 取消失败');
    return;
  }

  // 5. 验证预约状态
  console.log('\n5. 验证取消后的预约状态...');
  const aptsAfter = await request('GET', '/api/schedule/appointments?pageSize=100');
  const aptsList = aptsAfter.data?.list || aptsAfter.data || [];
  const chenAfter = aptsList.find(a => a.id === chen.id);
  console.log(`   预约状态: ${chenAfter?.status} ${chenAfter?.status === 'cancelled' ? '✅' : '❌'}`);

  // 6. 验证占用块
  console.log('\n6. 验证取消后的占用块...');
  const occAfterResp = await request('GET', '/api/occupancy?pageSize=100');
  const occAfter = occAfterResp.data?.list || occAfterResp.data || [];
  const relatedOccAfter = occAfter.filter(o => o.orderIds?.includes(chen.id));
  console.log(`   相关占用块数量: ${relatedOccAfter.length}`);
  let allCancelled = true;
  relatedOccAfter.forEach(o => {
    const ok = o.status === 'cancelled';
    if (!ok) allCancelled = false;
    console.log(`     - ${o.id} | itemId: ${o.itemId} | status: ${o.status} ${ok ? '✅' : '❌'}`);
  });
  console.log(`   全部已取消: ${allCancelled ? '✅ 是' : '❌ 否'}`);

  // 7. 验证活跃占用中没有这些
  console.log('\n7. 验证活跃占用中不再有这些礼服...');
  const activeOccAfter = occAfter.filter(o => 
    o.status === 'active' && 
    (chen.dressItems || []).some(d => d.itemId === o.itemId) &&
    o.orderIds?.includes(chen.id)
  );
  console.log(`   相关活跃占用数量: ${activeOccAfter.length} ${activeOccAfter.length === 0 ? '✅（已全部释放）' : '❌（仍有占用）'}`);

  // 8. 验证批次单品状态恢复为available
  console.log('\n8. 验证批次单品状态恢复...');
  const batchesAfterResp = await request('GET', '/api/batches?pageSize=100');
  const batchesAfter = batchesAfterResp.data?.list || batchesAfterResp.data || [];
  const itemsStatusAfter = [];
  let allAvailable = true;
  (chen.dressItems || []).forEach(d => {
    for (const b of batchesAfter) {
      const bi = b.items?.find(i => i.itemId === d.itemId);
      if (bi) {
        const ok = bi.status === 'available';
        if (!ok) allAvailable = false;
        itemsStatusAfter.push({ itemId: d.itemId, rfid: d.rfid, status: bi.status });
        console.log(`     - ${d.rfid}: ${bi.status} ${ok ? '✅' : '❌'}`);
        break;
      }
    }
  });
  console.log(`   全部恢复available: ${allAvailable ? '✅ 是' : '❌ 否'}`);

  // 9. 汇总
  console.log('\n=== 测试汇总 ===');
  const results = [
    ['预约状态 = cancelled', chenAfter?.status === 'cancelled'],
    ['所有占用块 = cancelled', allCancelled],
    ['活跃占用 = 0', activeOccAfter.length === 0],
    ['所有单品 = available', allAvailable],
  ];
  let passCount = 0;
  results.forEach(([name, ok]) => {
    if (ok) passCount++;
    console.log(`  ${ok ? '✅' : '❌'} ${name}`);
  });
  console.log(`\n通过: ${passCount}/${results.length}`);
  if (passCount === results.length) {
    console.log('🎉 全部通过！需求3和4验证成功！');
  }
}

main().catch(console.error);
