// ==========================================
// 3. 선박 통제기준 및 항로·기항지별 맞춤 관측소 매핑 파서
// ==========================================
function parseVesselControlCriteria(rawName, decision, route, notes, ports = '') {
    let fullText = ((rawName || '') + " " + (decision || '') + " " + (notes || '') + " " + (ports || '')).replace(/\s/g, '');
    let r = (route || '').replace(/\s/g, '');
    let p = (ports || '').replace(/\s/g, '');

    let tonnage = 0;
    let tonMatch = (rawName || '').match(/([\d,]+)\s*G\s*\/\s*T/i);
    if (tonMatch) tonnage = parseFloat(tonMatch[1].replace(/,/g, ''));

    let isCaptainOpinion = fullText.includes("선장의견") || fullText.includes("선장협의") || fullText.includes("선장의의견");
    let isOfficeDecision = fullText.includes("진도사무소") || fullText.includes("도초근무자") || fullText.includes("도초사무소") || fullText.includes("하의사무소") || fullText.includes("남강사무소");

    let officeName = null;
    if (fullText.includes("진도사무소")) officeName = "진도파견지";
    else if (fullText.includes("도초근무자") || fullText.includes("도초사무소")) officeName = "도초파견지";
    else if (fullText.includes("하의사무소")) officeName = "하의파견지";

    let windLimit = null;
    let windMatch = fullText.match(/(\d+(?:\.\d+)?)\s*m\/s/i);
    if (windMatch) {
        let parsedW = parseFloat(windMatch[1]);
        if (parsedW >= 5.0) windLimit = parsedW;
    }

    let sigWaveLimit = null;
    let maxWaveLimit = null;

    let sigMatch = fullText.match(/유의파고[:\s]*(\d+(?:\.\d+)?)\s*m/i);
    if (sigMatch && parseFloat(sigMatch[1]) >= 1.0) sigWaveLimit = parseFloat(sigMatch[1]);

    let maxMatch = fullText.match(/최대파고[:\s]*(\d+(?:\.\d+)?)\s*m/i);
    if (maxMatch && parseFloat(maxMatch[1]) >= 1.0) maxWaveLimit = parseFloat(maxMatch[1]);

    if (!sigMatch && !maxMatch) {
        let genMatch = fullText.match(/파고[:\s]*(\d+(?:\.\d+)?)\s*m(?!\/s)/i);
        if (genMatch && parseFloat(genMatch[1]) >= 1.0) sigWaveLimit = parseFloat(genMatch[1]);
    }

    let stations = [];
    const addSt = (key) => { if (latestBuoyData[key] && !stations.includes(key)) stations.push(key); };

    if (r.startsWith("목포-") || p.includes("목포")) addSt('목포AWS');
    if (r.includes("진도") || p.includes("진도")) { addSt('진도조위'); addSt('진도파고'); }

    if (r.includes("향화-낙월") || r.includes("낙월") || p.includes("낙월")) {
        addSt('향화도조위');
        addSt('낙월도');
        addSt('낙월도파고');
    } else if (r.includes("향화-계마")) {
        addSt('향화도조위');
        addSt('계마항');
        addSt('영광파고');
    } else if (r.includes("향화") || p.includes("향화")) {
        addSt('향화도조위');
    }

    if (r.includes("계마-안마") || r.includes("안마") || p.includes("안마")) {
        addSt('계마항');
        addSt('안마도');
        addSt('영광파고');
    } else if (r.includes("계마") || p.includes("계마")) {
        addSt('계마항');
        addSt('영광파고');
    }

    if (r.includes("증도-자은") || r.includes("자은")) addSt('자은도');
    if (r.includes("송도-병풍")) addSt('지도');
    if (r.includes("송공") || p.includes("송공")) addSt('압해도');
    if (r.includes("가산") || p.includes("가산")) addSt('비금');
    if (p.includes("복호") || fullText.includes("복호")) { addSt('안좌'); addSt('안좌AWS'); }
    else if (fullText.includes("안좌")) { addSt('안좌'); }
    if (r.includes("상태서리") || r.includes("웅곡") || r.includes("하의") || p.includes("웅곡") || p.includes("당두") || p.includes("상태서리")) addSt('하의도');
    if (r.includes("도초-우이") || p.includes("우이")) addSt('우이도조사원');
    if (r.includes("외달") || p.includes("외달")) addSt('외달도');

    const isGageodoVessel = r.includes("가거도") || p.includes("가거도") || fullText.includes("핑크돌핀") || fullText.includes("뉴퀸");
    if (isGageodoVessel) {
        addSt('가거도'); addSt('가거도등대'); addSt('가거초조사원'); addSt('가거도AWS'); addSt('하태도');
    }
    if (r.includes("홍도") || p.includes("홍도")) { addSt('홍도'); addSt('홍도등대'); addSt('홍도AWS'); }
    if (r.includes("흑산") || p.includes("흑산")) { addSt('흑산도'); addSt('흑산도AWS'); }

    if (r.includes("율목") || r.includes("서거차") || r.includes("죽도") || p.includes("율목") || p.includes("서거차")) {
        addSt('조도파고'); addSt('맹골수도파고'); addSt('진도파고'); addSt('해수서파고'); addSt('하조도'); addSt('서거차조위'); addSt('서거차AWS'); addSt('상조도');
    } else if (r.includes("쉬미-가사") || p.includes("창유") || p.includes("조도")) {
        addSt('조도파고'); addSt('진도파고'); addSt('하조도'); addSt('수유AWS');
    }

    if (fullText.includes("옥도")) addSt('옥도');
    if (fullText.includes("신안")) addSt('신안');
    if (fullText.includes("칠발도") || r.includes("홍도") || r.includes("흑산")) addSt('칠발도');
    if (fullText.includes("추자도") || r.includes("제주")) {
        addSt('추자도'); addSt('추자조사원');
        if (r.includes("제주") || p.includes("제주")) addSt('제주항파고');
    }
    if (stations.length === 0) {
        if (fullText.includes("평수") || r.includes("남강") || r.includes("도초") || r.includes("상태")) {
            addSt('신안'); addSt('옥도');
        }
    }

    let relatedSeas = [];
    if (fullText.includes("북쪽안쪽먼바다") || fullText.includes("서해남부북쪽안쪽먼바다")) relatedSeas.push("서해남부북쪽안쪽먼바다");
    if (fullText.includes("남쪽안쪽먼바다") || fullText.includes("서해남부남쪽안쪽먼바다")) relatedSeas.push("서해남부남쪽안쪽먼바다");
    if (fullText.includes("전남중부앞바다") || fullText.includes("전남중부") || fullText.includes("서해남부앞바다(전남중부)")) relatedSeas.push("서해남부앞바다(전남중부)");
    if (fullText.includes("전남남부앞바다") || fullText.includes("전남남부") || fullText.includes("서해남부앞바다(전남남부)")) relatedSeas.push("서해남부앞바다(전남남부)");
    if (fullText.includes("전남북부앞바다") || fullText.includes("전남북부") || fullText.includes("서해남부앞바다(전남북부)")) relatedSeas.push("서해남부앞바다(전남북부)");
    if (fullText.includes("남해서부서쪽먼바다")) relatedSeas.push("남해서부서쪽먼바다");
    if (fullText.includes("제주도북부앞바다")) relatedSeas.push("제주도북부앞바다");

    if (relatedSeas.length === 0) {
        if (r.includes("홍도") || r.includes("흑산")) {
            relatedSeas.push(isGageodoVessel ? "서해남부남쪽안쪽먼바다" : "서해남부북쪽안쪽먼바다", "서해남부앞바다(전남중부)");
        } else if (r.includes("제주")) {
            relatedSeas.push("서해남부앞바다(전남중부)", "서해남부앞바다(전남남부)", "서해남부남쪽안쪽먼바다", "남해서부서쪽먼바다", "제주도북부앞바다");
        } else if (r.includes("안마") || r.includes("계마")) {
            relatedSeas.push("서해남부북쪽안쪽먼바다", "서해남부앞바다(전남북부)");
        } else if (r.includes("향화") || r.includes("낙월") || r.includes("송이")) {
            relatedSeas.push("서해남부앞바다(전남북부)");
        } else if (r.includes("진도") || r.includes("가사") || r.includes("쉬미") || r.includes("율목")) {
            relatedSeas.push("서해남부앞바다(전남남부)", "서해남부남쪽안쪽먼바다");
        } else if (fullText.includes("평수")) {
            relatedSeas.push("서해남부앞바다(전남중부)");
        }
    }

    let isJodoPyungsu = fullText.includes("조도부근평수구역") || fullText.includes("조도부근평수");
    let isYulmokRoute = r.includes("율목") || fullText.includes("목포-율목") || fullText.includes("평수구역으로단축운항");
    let isPyungSuOnly = (fullText.includes("(평수)") && !fullText.includes("연해") && !fullText.includes("먼바다")) || isJodoPyungsu;
    let isJejuMegaShip = (tonnage >= 10000) && (r.includes("제주") || fullText.includes("제주"));
    let hasBypassRoute = fullText.includes("우회항로") || (r.includes("목포") && r.includes("제주"));

    let rawAreaText = ((rawName || '') + " " + (decision || '') + " " + (notes || ''));
    let areaMatch = rawAreaText.match(/\(([^)]*(?:평수|연해|앞바다|먼바다|근해)[^)]*)\)/);
    let navArea = areaMatch ? areaMatch[1].trim() : '';

    if (navArea.includes('핵심') || navArea.includes('통제')) navArea = '평수';
    if (!navArea) {
        let decClean = (decision || '').replace(/\s/g, '');
        if (decClean.includes('평수구역') && !decClean.includes('연해') && !decClean.includes('먼바다')) navArea = '평수';
        else if (decClean.includes('연해') && decClean.includes('먼바다')) navArea = '연해/먼바다';
        else if (decClean.includes('먼바다')) navArea = '먼바다';
        else if (decClean.includes('연해')) navArea = '연해';
    }

    return {
        tonnage, navArea, isCaptainOpinion, isOfficeDecision, officeName,
        stations, windLimit, sigWaveLimit, maxWaveLimit, relatedSeas,
        isPyungSuOnly, isJodoPyungsu, isYulmokRoute, isJejuMegaShip, hasBypassRoute
    };
}

// ==========================================
// 4. 상황판 및 과거 이력 타임테이블 모달
// ==========================================
window.toggleMeteoDetailRow = function(shipCode) {
    const detailRow = document.getElementById(`meteo-detail-${shipCode}`);
    if (!detailRow) return;
    const isShowing = detailRow.style.display !== 'none';
    detailRow.style.display = isShowing ? 'none' : 'table-row';
    const icon = document.getElementById(`meteo-toggle-icon-${shipCode}`);
    if (icon) icon.innerText = isShowing ? '▼' : '▲';
};

function renderWeatherHistoryModalBody(stKey, isLoading = false) {
    const stData = latestBuoyData[stKey];
    const stName = stData ? (stData.name || stKey) : stKey;
    const historyArr = buildContinuousHistoryForModal(stKey);

    const modalEl = document.getElementById('weather-history-modal');
    if (!modalEl) return;

    let isAws = (stData && stData.type === 'aws');
    let isMarineBuoy = (stData && stData.type === 'buoy');
    let isWaveBuoy = (stData && stData.type === 'wavebuoy');
    let isWindOnly = (stData && (stData.type === 'nmpnt' || (stData.sigWave === null && !isAws)));
    let rangeLabel = isAws ? '최근 1시간 (1분 단위)' : '최근 6시간';
    let colSpanCount = isAws ? 5 : (isMarineBuoy ? 7 : (isWindOnly ? 4 : (isWaveBuoy ? 4 : 6)));

    let rowsHtml = '';
    if (isLoading && historyArr.length <= 2) {
        rowsHtml = `<tr><td colspan="${colSpanCount}" style="text-align:center; padding:24px; color:#0284C7; font-weight:bold;">📡 [${stName}] 최근 1시간 1분 단위 실측 이력을 불러오는 중입니다...</td></tr>`;
    } else if (historyArr.length === 0) {
        rowsHtml = `<tr><td colspan="${colSpanCount}" style="text-align:center; padding:24px; color:#94A3B8;">${rangeLabel} 이내 수집된 관측 이력이 없습니다.</td></tr>`;
    } else {
        let sortedList = [...historyArr].sort((a, b) => (b.sortKey || b.time || '').localeCompare(a.sortKey || a.time || ''));
        sortedList.forEach(h => {
            let tStr = h.time || '-';
            let wDir = h.windDir || '-';
            let wSpd = (!isNaN(parseFloat(h.wind)) && h.wind !== '-') ? parseFloat(h.wind).toFixed(1) : '-';
            let gSpd = (!isNaN(parseFloat(h.gust)) && h.gust !== '-') ? parseFloat(h.gust).toFixed(1) : '-';
            let sigW = (!isNaN(parseFloat(h.sigWave)) && h.sigWave !== '-') ? parseFloat(h.sigWave).toFixed(1) : '-';
            let maxW = (!isNaN(parseFloat(h.maxWave)) && h.maxWave !== '-') ? parseFloat(h.maxWave).toFixed(1) : '-';

            if (isAws) {
                rowsHtml += `
                    <tr>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${tStr}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${stName}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${wDir}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold;">${wSpd}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold; color:#D97706;">${gSpd}</td>
                    </tr>
                `;
            } else if (isMarineBuoy) {
                rowsHtml += `
                    <tr>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${tStr}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${stName}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${wDir}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold;">${wSpd}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold; color:#D97706;">${gSpd}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${sigW}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${maxW}</td>
                    </tr>
                `;
            } else if (isWindOnly) {
                rowsHtml += `
                    <tr>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${tStr}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${stName}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${wDir}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold;">${wSpd}</td>
                    </tr>
                `;
            } else if (isWaveBuoy) {
                rowsHtml += `
                    <tr>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${tStr}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${stName}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold;">${sigW}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold;">${maxW}</td>
                    </tr>
                `;
            } else {
                rowsHtml += `
                    <tr>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${tStr}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${stName}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${wDir}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold;">${wSpd}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${sigW}</td>
                        <td style="padding:8px; border-bottom:1px solid #E2E8F0; text-align:center;">${maxW}</td>
                    </tr>
                `;
            }
        });
    }

    let headerCols = '';
    if (isAws) {
        headerCols = `<th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">시간</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">관측소</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍향</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">평균풍속(m/s)</th><th style="padding:10px; background:#FEF3C7; color:#92400E; border-bottom:2px solid #CBD5E1;">순간바람(m/s)</th>`;
    } else if (isMarineBuoy) {
        headerCols = `<th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">시간</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">관측소</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍향</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍속(m/s)</th><th style="padding:10px; background:#FEF3C7; color:#92400E; border-bottom:2px solid #CBD5E1;">순간풍속(m/s)</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">유의파고(m)</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">최대파고(m)</th>`;
    } else if (isWindOnly) {
        headerCols = `<th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">시간</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">관측소</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍향</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍속(m/s)</th>`;
    } else if (isWaveBuoy) {
        headerCols = `<th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">시간</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">관측소</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">유의파고(m)</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">최대파고(m)</th>`;
    } else {
        headerCols = `<th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">시간</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">관측소</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍향</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">풍속(m/s)</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">유의파고(m)</th><th style="padding:10px; background:#F8FAFC; border-bottom:2px solid #CBD5E1;">최대파고(m)</th>`;
    }

    modalEl.innerHTML = `
        <div style="background:#fff; width:680px; max-width:95vw; max-height:85vh; border-radius:12px; box-shadow:0 10px 25px rgba(0,0,0,0.25); display:flex; flex-direction:column; overflow:hidden;">
            <div style="padding:15px 20px; background:#1E293B; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                <h3 style="margin:0; font-size:15.5px;">📈 [${stName}] ${rangeLabel} 기상 관측 이력 (${historyArr.length}건)</h3>
                <button onclick="document.getElementById('weather-history-modal').style.display='none'" style="background:none; border:none; color:#fff; font-size:18px; cursor:pointer; font-weight:bold;">✕</button>
            </div>
            <div style="padding:18px; overflow-y:auto; flex:1;">
                <table style="width:100%; border-collapse:collapse; font-size:13px; color:#334155;">
                    <thead><tr>${headerCols}</tr></thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>
            <div style="padding:12px 20px; background:#F1F5F9; text-align:right; border-top:1px solid #E2E8F0;">
                <button onclick="document.getElementById('weather-history-modal').style.display='none'" style="padding:6px 16px; background:#475569; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:13px; font-weight:bold;">닫기</button>
            </div>
        </div>
    `;
    modalEl.style.display = 'flex';
}

window.openWeatherHistoryModal = async function(stKey) {
    const stData = latestBuoyData[stKey];
    let modalEl = document.getElementById('weather-history-modal');
    if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'weather-history-modal';
        modalEl.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.55); z-index:99999; display:flex; align-items:center; justify-content:center;';
        document.body.appendChild(modalEl);
    }

    const isAws = (stData && stData.type === 'aws' && stData.stnId);
    renderWeatherHistoryModalBody(stKey, isAws);

    if (isAws) {
        try {
            let authKey = localStorage.getItem("kma_apihub_authkey") || DEFAULT_KMA_AUTHKEY;
            const textAwsSingle = await fetchKmaApi("aws", authKey, 20000, `&stn=${encodeURIComponent(stData.stnId)}`);
            if (textAwsSingle) {
                parseAwsTextData(textAwsSingle);
                saveStationHistoryCache();
            }
        } catch (e) {}
        renderWeatherHistoryModalBody(stKey, false);
    }
};

function buildMeteoSubTableHtml(parsed, shipName, routeName) {
    if (!parsed.stations || parsed.stations.length === 0) {
        return `<div style="text-align:center; padding:12px; color:#94A3B8;">연계된 관측소 정보가 없습니다. (선장 또는 파견지 협의 항로)</div>`;
    }

    let rowsHtml = '';
    const wLimit = parsed.windLimit || 12.0;

    parsed.stations.forEach(stKey => {
        const stData = latestBuoyData[stKey];
        if (!stData) return;

        let agencyBadge = '';
        if (stData.type === 'buoy') agencyBadge = '<span style="background:#E0F2FE; color:#0369A1; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10.5px;">기상청 부이</span>';
        else if (stData.type === 'wavebuoy') agencyBadge = '<span style="background:#DBEAFE; color:#1E40AF; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10.5px;">파고부이</span>';
        else if (stData.type === 'aws') agencyBadge = '<span style="background:#CCFBF1; color:#0F766E; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10.5px;">기상청 AWS</span>';
        else if (stData.type === 'beacon') agencyBadge = '<span style="background:#EDE9FE; color:#6D28D9; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10.5px;">기상청 등표</span>';
        else if (stData.type === 'nmpnt') agencyBadge = '<span style="background:#EFF6FF; color:#1D4ED8; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10.5px;">측위정보원</span>';
        else if (stData.type === 'khoa') agencyBadge = '<span style="background:#ECFDF5; color:#047857; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:10.5px;">해양조사원</span>';

        const windVal = parseFloat(stData.wind);
        const gustVal = parseFloat(stData.gust);
        const hasWind = (stData.wind !== null && stData.wind !== '-' && !isNaN(windVal));
        const hasGust = ((stData.type === 'aws' || stData.type === 'buoy') && stData.gust !== null && stData.gust !== '-' && !isNaN(gustVal));

        let windStyle = '';
        if (hasWind) {
            if (windVal >= wLimit) windStyle = 'color:#DC2626; font-weight:bold; background:#FEE2E2;';
            else if (windVal >= wLimit * 0.85 || (hasGust && gustVal >= wLimit * 0.85)) windStyle = 'color:#D97706; font-weight:bold; background:#FEF3C7;';
        }

        const sigVal = parseFloat(stData.sigWave);
        const maxVal = parseFloat(stData.maxWave);
        let waveStr = '-';
        if (stData.sigWave === null) waveStr = '<span style="color:#94A3B8;">풍속 전용</span>';
        else if (!isNaN(sigVal) && !isNaN(maxVal)) waveStr = `유의 ${sigVal.toFixed(1)}m / 최대 ${maxVal.toFixed(1)}m`;
        else if (!isNaN(sigVal)) waveStr = `유의 ${sigVal.toFixed(1)}m`;

        let windDisplay = '<span style="color:#94A3B8;">수신대기</span>';
        if (stData.type === 'wavebuoy') {
            windDisplay = '<span style="color:#94A3B8;">파고 전용</span>';
        } else if (hasWind) {
            windDisplay = `${windVal.toFixed(1)} m/s (${stData.windDir || '-'})`;
            if (hasGust) windDisplay += ` <span style="color:#D97706; font-weight:bold;">[순간 ${gustVal.toFixed(1)}m/s]</span>`;
        }

        rowsHtml += `
            <tr>
                <td>${agencyBadge}</td>
                <td><strong style="cursor:pointer; color:#0284C7; text-decoration:underline;" onclick="openWeatherHistoryModal('${stKey}')" title="클릭 시 '${stData.name || stKey}' 과거 이력 조회">${stData.name || stKey}</strong></td>
                <td style="${windStyle}">${windDisplay}</td>
                <td>${waveStr}</td>
                <td><span style="color:#059669; font-weight:bold;">실시간 연동</span></td>
            </tr>
        `;
    });

    return `
        <div class="meteo-detail-container">
            <div class="meteo-detail-header">
                <span>📊 [${routeName}] ${shipName} — 연계 관측소 실시간 관측 상세 테이블 (관측소명 클릭 시 과거 이력 조회)</span>
                <span style="font-size:11.5px; color:#64748B; font-weight:normal;">선박 통제기준: 풍속 ${wLimit}m/s ${parsed.sigWaveLimit ? '/ 유의파고 ' + parsed.sigWaveLimit + 'm' : ''}</span>
            </div>
            <table class="meteo-sub-table">
                <thead>
                    <tr>
                        <th style="width: 16%;">관측 기관</th>
                        <th style="width: 22%;">관측소명 (클릭 조회)</th>
                        <th style="width: 28%;">풍향 / 풍속 (순간바람)</th>
                        <th style="width: 22%;">파고 (유의/최대)</th>
                        <th style="width: 12%;">상태</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
        </div>
    `;
}

function buildNavAreaBadgeHtml(navArea) {
    if (!navArea) return '';
    let isPyung = navArea.includes('평수') && !navArea.includes('연해') && !navArea.includes('먼바다') && !navArea.includes('앞바다');
    let badgeStyle = isPyung
        ? 'color:#0284C7; background:#E0F2FE; border:1px solid #BAE6FD;'
        : 'color:#4338CA; background:#EEF2FF; border:1px solid #C7D2FE;';
    return ` <span style="font-size:11px; font-weight:600; padding:1px 5px; border-radius:4px; ${badgeStyle}">(${navArea})</span>`;
}

let boardSearchQuery = '';

window.handleBoardSearchInput = function(val) {
    boardSearchQuery = (val || '').toLowerCase().replace(/\s+/g, '');
    renderOperationBoard();
};

window.handleBoardShipNameClick = function(event, shipCode) {
    if (event) event.stopPropagation();
    if (typeof window.navigateToVesselDetail === 'function') {
        window.navigateToVesselDetail(shipCode);
    }
};

function renderOperationBoard() {
    const tbody = document.getElementById('board-tbody');
    const mobileContainer = document.getElementById('board-mobile-cards');
    if (!tbody || !mobileContainer) return;

    let allShipsMap = {};
    if (typeof baseShipData !== 'undefined') {
        baseShipData.forEach((d, idx) => {
            let code = (d[1] || `idx_${idx}`).trim();
            let override = cloudCustomData[code] || {};
            allShipsMap[code] = {
                code: code,
                rawName: override.rawName !== undefined ? override.rawName : d[0],
                route: override.route !== undefined ? override.route : d[2],
                ports: override.ports !== undefined ? override.ports : d[4],
                decision: override.decision !== undefined ? override.decision : d[7],
                notes: override.notes !== undefined ? override.notes : d[5],
                deployedTarget: override.deployedTarget ? String(override.deployedTarget).trim() : null,
                isHidden: !!override.isHidden,
                isDeleted: !!override.isDeleted
            };
        });
    }

    customAddedShips.forEach(s => {
        let code = String(s.id).trim();
        allShipsMap[code] = {
            code: code,
            rawName: s.rawName || '신규선박',
            route: s.route || '기타항로',
            ports: s.ports || '',
            decision: s.decision || '-',
            notes: s.notes || '',
            deployedTarget: s.deployedTarget ? String(s.deployedTarget).trim() : null,
            isHidden: !!s.isHidden,
            isDeleted: !!s.isDeleted
        };
    });

    let deployedMap = {};
    for (let c in allShipsMap) {
        let s = allShipsMap[c];
        if (!s.isDeleted && s.deployedTarget) deployedMap[s.deployedTarget] = s;
    }

    let displayList = [];
    for (let c in allShipsMap) {
        let s = allShipsMap[c];
        if (s.isDeleted) continue;
        let isOriginalReserve = (s.route || '').trim() === '예비선';
        let isDeployedReserve = isOriginalReserve && !!s.deployedTarget;
        if (isOriginalReserve && !isDeployedReserve) continue;
        if (s.isHidden && !isDeployedReserve) continue;
        displayList.push(s);
    }

    displayList.sort((a, b) => {
        let aTarget = a.deployedTarget ? allShipsMap[a.deployedTarget] : null;
        let bTarget = b.deployedTarget ? allShipsMap[b.deployedTarget] : null;
        let aRoute = aTarget ? aTarget.route : a.route;
        let bRoute = bTarget ? bTarget.route : b.route;
        return (aRoute || '').localeCompare(bRoute || '', 'ko');
    });

    let countTotal = displayList.length;
    let countOk = 0;
    let countWarn = 0;
    let countDanger = 0;
    let countSpecial = 0;

    let rowsHtml = "";
    let mobileHtml = "";

    displayList.forEach(ship => {
        try {
            let cleanName = (ship.rawName || '').split('(')[0].split('\n')[0].trim();
            let isOriginalReserve = (ship.route || '').trim() === '예비선';
            let isDeployedReserve = isOriginalReserve && !!ship.deployedTarget;
            let targetShip = isDeployedReserve ? allShipsMap[ship.deployedTarget] : null;
            let isRestingBySub = !!deployedMap[ship.code];
            let substituteShip = isRestingBySub ? deployedMap[ship.code] : null;

            let ownParsed = parseVesselControlCriteria(ship.rawName, ship.decision, ship.route, ship.notes, ship.ports);
            let parsed = ownParsed;
            let effectiveRoute = ship.route;

            if (isDeployedReserve && targetShip) {
                let targetParsed = parseVesselControlCriteria(targetShip.rawName, targetShip.decision, targetShip.route, targetShip.notes, targetShip.ports);
                effectiveRoute = targetShip.route;
                parsed = {
                    tonnage: ownParsed.tonnage,
                    navArea: targetParsed.navArea || ownParsed.navArea,
                    isCaptainOpinion: targetParsed.isCaptainOpinion,
                    isOfficeDecision: targetParsed.isOfficeDecision,
                    officeName: targetParsed.officeName,
                    stations: targetParsed.stations,
                    windLimit: targetParsed.windLimit,
                    sigWaveLimit: targetParsed.sigWaveLimit,
                    maxWaveLimit: targetParsed.maxWaveLimit,
                    relatedSeas: targetParsed.relatedSeas,
                    isPyungSuOnly: targetParsed.isPyungSuOnly,
                    isJodoPyungsu: targetParsed.isJodoPyungsu,
                    isYulmokRoute: targetParsed.isYulmokRoute,
                    isJejuMegaShip: false,
                    hasBypassRoute: targetParsed.hasBypassRoute
                };
            }

            let areaBadgeHtml = buildNavAreaBadgeHtml(parsed.navArea);
            let tonnageText = ownParsed.tonnage ? `${ownParsed.tonnage.toLocaleString()}G/T` : '-';

            if (isRestingBySub && !ship.isHidden) {
                let subCleanName = (substituteShip.rawName || '').split('(')[0].split('\n')[0].trim();
                rowsHtml += `
                    <tr class="resting-row">
                        <td><strong>${ship.route}</strong>${areaBadgeHtml}</td>
                        <td><strong style="color:#0284C7; text-decoration:underline; cursor:pointer;" onclick="handleBoardShipNameClick(event, '${ship.code}')">${cleanName}</strong> <span style="font-size:11px; color:#64748B;">(${tonnageText})</span></td>
                        <td colspan="3" style="text-align:center; color:#64748B;">대체선 [${subCleanName}] 투입에 따른 운항정지 및 정비</td>
                        <td><span class="status-badge badge-off">⚪ 휴항/정비 (${subCleanName} 대선)</span></td>
                        <td style="color:#94A3B8;">-</td>
                    </tr>
                `;
                return;
            }

            let activeWarningItems = [];
            let hasRealIssuedWarning = false;
            let hasPreWarning = false;
            let hasGaleGyeongbo = false;
            let isUsingBypassRoute = false;

            const westSouthAlert = activeSeaWarnings['서해남부남쪽안쪽먼바다'] || '';
            const southWestAlert = activeSeaWarnings['남해서부서쪽먼바다'] || '';
            const isWestSouthGyeongbo = westSouthAlert.includes('경보') && !westSouthAlert.includes('예비') && !westSouthAlert.includes('예정');
            const isSouthWestGyeongbo = southWestAlert.includes('경보') && !southWestAlert.includes('예비') && !southWestAlert.includes('예정');
            const hasBothGaleGyeongbo = isWestSouthGyeongbo && isSouthWestGyeongbo;

            if (parsed.relatedSeas && parsed.relatedSeas.length > 0) {
                for (let sea of parsed.relatedSeas) {
                    let alertType = activeSeaWarnings[sea];
                    if (alertType) {
                        activeWarningItems.push({ sea: sea, alert: alertType });
                        if (alertType.includes('예비') || alertType.includes('예정')) {
                            hasPreWarning = true;
                        } else {
                            hasRealIssuedWarning = true;
                            if (alertType.includes('경보')) {
                                if (parsed.hasBypassRoute && (sea === '서해남부남쪽안쪽먼바다' || sea === '남해서부서쪽먼바다')) {
                                    if (hasBothGaleGyeongbo) {
                                        hasGaleGyeongbo = true;
                                    } else {
                                        isUsingBypassRoute = true;
                                    }
                                } else {
                                    hasGaleGyeongbo = true;
                                }
                            }
                        }
                    }
                }
            }

            let status = 'ok';
            let statusBadge = '';
            let currentDisplay = '';
            let criteriaDisplay = '';
            let pointDisplay = '';

            let isAutoControlledByWarning = false;
            if (hasRealIssuedWarning && parsed.tonnage < 2000 && !parsed.isPyungSuOnly && !parsed.isYulmokRoute) isAutoControlledByWarning = true;

            let wLimit = (parsed.windLimit && parsed.windLimit >= 5.0) ? parsed.windLimit : 12.0;
            let sigLimit = (parsed.sigWaveLimit && parsed.sigWaveLimit >= 1.0) ? parsed.sigWaveLimit : 2.0;
            let maxLimit = (parsed.maxWaveLimit && parsed.maxWaveLimit >= 1.0) ? parsed.maxWaveLimit : 3.0;

            let isAnyWindDanger = false;
            let isAnyWindWarn = false;
            let isAnyWaveDanger = false;
            let isAnyWaveWarn = false;

            if (parsed.stations && parsed.stations.length > 0) {
                let stationPoints = [];
                let stationRenders = [];

                parsed.stations.forEach(stKey => {
                    let stData = latestBuoyData[stKey];
                    if (!stData) return;

                    let stTitle = stData.name || stKey;
                    let isAws = (stData.type === 'aws');
                    let isWaveBuoy = (stData.type === 'wavebuoy');
                    let isBeacon = (stData.type === 'beacon');
                    let isNmpnt = (stData.type === 'nmpnt');
                    let isKhoa = (stData.type === 'khoa');
                    let isTideOnlyWind = (stData.sigWave === null);

                    let windVal = Number(stData.wind);
                    let gustVal = Number(stData.gust);
                    let hasRealWind = (!isWaveBuoy && stData.wind !== '-' && stData.wind !== null && !isNaN(windVal) && windVal >= 0 && windVal < 100);
                    let hasRealGust = ((isAws || stData.type === 'buoy') && stData.gust !== '-' && stData.gust !== null && !isNaN(gustVal) && gustVal >= 0 && gustVal < 120);

                    if (hasRealWind && (windVal >= wLimit)) isAnyWindDanger = true;
                    else if (hasRealWind && (windVal >= (wLimit * 0.85))) isAnyWindWarn = true;

                    if (hasRealGust && (gustVal >= wLimit)) {
                        if (!isAnyWindDanger) isAnyWindWarn = true;
                    } else if (hasRealGust && (gustVal >= (wLimit * 0.85))) {
                        if (!isAnyWindDanger) isAnyWindWarn = true;
                    }

                    let sigVal = Number(stData.sigWave);
                    let maxVal = Number(stData.maxWave);
                    let hasRealSig = (stData.sigWave !== '-' && stData.sigWave !== null && !isNaN(sigVal) && sigVal >= 0 && sigVal <= 20);
                    let hasRealMax = (stData.maxWave !== '-' && stData.maxWave !== null && !isNaN(maxVal) && maxVal >= 0 && maxVal <= 20 && (!hasRealSig || maxVal >= sigVal));

                    if (!isAws && !isNmpnt && !isTideOnlyWind) {
                        if (hasRealSig && sigVal >= sigLimit) isAnyWaveDanger = true;
                        else if (hasRealSig && sigVal >= (sigLimit * 0.85)) isAnyWaveWarn = true;

                        if (parsed.maxWaveLimit && hasRealMax && maxVal >= maxLimit) isAnyWaveDanger = true;
                    }

                    let windText = hasRealWind ? `${windVal.toFixed(1)}m/s (${stData.windDir || '-'})` : `<span style="color:#94A3B8;">수신대기</span>`;
                    if (hasRealWind && hasRealGust) {
                        windText += ` <span style="color:#D97706; font-weight:bold;">(순간 ${gustVal.toFixed(1)}m/s)</span>`;
                    }

                    let waveText = `<span style="color:#94A3B8;">수신대기</span>`;
                    if (hasRealSig && hasRealMax) waveText = `유의 ${sigVal.toFixed(1)}m (최대 ${maxVal.toFixed(1)}m)`;
                    else if (hasRealSig) waveText = `유의 ${sigVal.toFixed(1)}m`;

                    let clickableTitle = `<span style="cursor:pointer; color:#0284C7; text-decoration:underline;" onclick="event.stopPropagation(); openWeatherHistoryModal('${stKey}')" title="클릭 시 '${stTitle}' 과거 이력 조회">${stTitle}</span>`;

                    if (isWaveBuoy) {
                        stationPoints.push(`🌊 ${clickableTitle}`);
                        stationRenders.push(`<div style="margin-bottom:3px;"><span style="font-size:11px;">[${clickableTitle}]</span> 파고: ${waveText}</div>`);
                    } else if (isKhoa) {
                        stationPoints.push(`🌊 ${clickableTitle}`);
                        stationRenders.push(`<div style="margin-bottom:3px;"><span style="font-size:11px;">[${clickableTitle}]</span> 풍속: ${windText}${!isTideOnlyWind ? ' / 파고: ' + waveText : ''}</div>`);
                    } else if (isNmpnt) {
                        stationPoints.push(`🏢 ${clickableTitle}`);
                        stationRenders.push(`<div style="margin-bottom:3px;"><span style="font-size:11px;">[${clickableTitle}]</span> 풍속: ${windText}</div>`);
                    } else if (isAws) {
                        stationPoints.push(`📡 ${clickableTitle}`);
                        stationRenders.push(`<div style="margin-bottom:3px;"><span style="font-size:11px;">[${clickableTitle}]</span> 풍속: ${windText}</div>`);
                    } else if (isBeacon) {
                        stationPoints.push(`🗼 ${clickableTitle}`);
                        stationRenders.push(`<div style="margin-bottom:3px;"><span style="font-size:11px;">[${clickableTitle}]</span> 풍속: ${windText}${hasRealSig ? ' / 파고: ' + waveText : ''}</div>`);
                    } else {
                        stationPoints.push(`📍 ${clickableTitle}`);
                        stationRenders.push(`<div style="margin-bottom:3px;"><span style="font-size:11px;">[${clickableTitle}]</span> 풍속: ${windText} / 파고: ${waveText}</div>`);
                    }
                });

                pointDisplay = stationPoints.join('<br>');
                currentDisplay = stationRenders.join('');
                criteriaDisplay = `풍속 ${wLimit}m/s<br>${parsed.sigWaveLimit ? '유의 ' + parsed.sigWaveLimit + 'm' : '파고 2.0m'}`;
            }

            if (parsed.tonnage >= 2000) {
                if (hasBothGaleGyeongbo) {
                    status = 'danger'; statusBadge = '<span class="status-badge badge-danger">🔴 통제위험(풍랑경보)</span>'; countDanger++;
                } else if (isAnyWindDanger || isAnyWaveDanger) {
                    status = 'danger'; statusBadge = '<span class="status-badge badge-danger">🔴 통제위험</span>'; countDanger++;
                } else if (isAnyWindWarn || isAnyWaveWarn) {
                    status = 'warn'; statusBadge = '<span class="status-badge badge-warn">🟡 통제주의</span>'; countWarn++;
                } else if (isUsingBypassRoute || isWestSouthGyeongbo || isSouthWestGyeongbo) {
                    status = 'ok'; statusBadge = '<span class="status-badge badge-ok">🟢 정상 (우회항로 가능)</span>'; countOk++;
                } else {
                    status = 'ok'; statusBadge = '<span class="status-badge badge-ok">🟢 정상 (2,000G/T 이상)</span>'; countOk++;
                }
            } else if (isAutoControlledByWarning) {
                status = 'danger'; statusBadge = '<span class="status-badge badge-danger">🔴 자동통제(특보발효)</span>'; countDanger++;
            } else if (parsed.isYulmokRoute) {
                if (isAnyWindDanger || isAnyWaveDanger) { status = 'danger'; statusBadge = '<span class="status-badge badge-danger">🔴 통제위험</span>'; countDanger++; }
                else if (isAnyWindWarn || isAnyWaveWarn || hasPreWarning) { status = 'warn'; statusBadge = `<span class="status-badge badge-warn">🟡 평수단축운항</span>`; countWarn++; }
                else { status = 'ok'; statusBadge = `<span class="status-badge badge-ok">🟢 정상</span>`; countOk++; }
            } else if (parsed.isPyungSuOnly) {
                if (isAnyWindDanger || isAnyWaveDanger) { status = 'danger'; statusBadge = '<span class="status-badge badge-danger">🔴 통제위험</span>'; countDanger++; }
                else if (isAnyWindWarn || isAnyWaveWarn || hasPreWarning) {
                    status = 'warn';
                    statusBadge = parsed.isCaptainOpinion
                        ? '<span class="status-badge badge-warn">🟡 통제주의(선장협의)</span>'
                        : '<span class="status-badge badge-warn">🟡 통제주의</span>';
                    countWarn++;
                } else {
                    status = 'ok';
                    statusBadge = `<span class="status-badge badge-ok">🟢 정상 (평수)</span>`;
                    countOk++;
                }
            } else if (parsed.stations && parsed.stations.length > 0) {
                if (isAnyWindDanger || isAnyWaveDanger) {
                    status = 'danger'; statusBadge = '<span class="status-badge badge-danger">🔴 통제위험</span>'; countDanger++;
                } else if (isAnyWindWarn || isAnyWaveWarn || hasPreWarning) {
                    status = 'warn';
                    statusBadge = parsed.isCaptainOpinion
                        ? '<span class="status-badge badge-warn">🟡 통제주의(선장협의)</span>'
                        : '<span class="status-badge badge-warn">🟡 통제주의(예비/근접)</span>';
                    countWarn++;
                } else {
                    status = 'ok';
                    statusBadge = '<span class="status-badge badge-ok">🟢 정상</span>';
                    countOk++;
                }
            } else if (parsed.isCaptainOpinion) {
                status = 'captain'; statusBadge = '<span class="status-badge badge-captain">🔵 선장협의</span>'; countSpecial++;
            } else if (parsed.isOfficeDecision) {
                status = 'office'; statusBadge = '<span class="status-badge badge-office">🏢 파견지결정</span>'; countSpecial++;
            } else {
                status = 'office'; statusBadge = '<span class="status-badge badge-office">운항확인</span>'; countSpecial++;
            }

            let warningCellHtml = '<span style="color:#94A3B8; font-weight:bold;">-</span>';
            if (activeWarningItems.length > 0) {
                warningCellHtml = activeWarningItems.map(w => {
                    let isAdv = w.alert.includes('예비') || w.alert.includes('예정');
                    return `<span class="warn-alert-badge ${isAdv ? 'warning-adv' : ''}">🚨 ${w.sea} ${w.alert}</span>`;
                }).join('<br>');
            }

            let isFiltered = false;
            if (boardFilterMode === 'danger' && status !== 'danger') isFiltered = true;
            if (boardFilterMode === 'warn_danger' && (status !== 'warn' && status !== 'danger')) isFiltered = true;
            if (boardFilterMode === 'special' && (status !== 'captain' && status !== 'office')) isFiltered = true;
            if (boardFilterMode === 'ok' && status !== 'ok') isFiltered = true;

            if (!isFiltered && boardSearchQuery) {
                let stNames = (parsed.stations || [])
                    .map(k => (latestBuoyData[k] && latestBuoyData[k].name) ? latestBuoyData[k].name : k)
                    .join(' ');
                let warnNames = activeWarningItems.map(w => `${w.sea} ${w.alert}`).join(' ');
                let searchableText = `${effectiveRoute} ${parsed.navArea || ''} ${cleanName} ${ship.rawName || ''} ${ship.ports || ''} ${ship.notes || ''} ${stNames} ${warnNames}`
                    .toLowerCase()
                    .replace(/\s+/g, '');
                if (!searchableText.includes(boardSearchQuery)) {
                    isFiltered = true;
                }
            }

            if (!isFiltered) {
                rowsHtml += `
                    <tr id="ship-row-${ship.code}">
                        <td><strong>${effectiveRoute}</strong>${areaBadgeHtml}</td>
                        <td><strong style="color:#0284C7; text-decoration:underline; cursor:pointer;" onclick="handleBoardShipNameClick(event, '${ship.code}')" title="클릭 시 [${cleanName}] 기초자료로 이동">${cleanName}</strong> <span style="font-size:11px; color:#64748B;">(${tonnageText})</span></td>
                        <td class="clickable-meteo-cell" onclick="toggleMeteoDetailRow('${ship.code}')" title="클릭 시 관측 상세 테이블이 펼쳐집니다.">
                            ${pointDisplay || '-'} <span class="meteo-expand-indicator" id="meteo-toggle-icon-${ship.code}">▼</span>
                        </td>
                        <td class="clickable-meteo-cell" onclick="toggleMeteoDetailRow('${ship.code}')" title="클릭 시 관측 상세 테이블이 펼쳐집니다.">
                            ${currentDisplay || '-'}
                        </td>
                        <td style="color:#475569;">${criteriaDisplay || '-'}</td>
                        <td>${statusBadge}</td>
                        <td>${warningCellHtml}</td>
                    </tr>
                    <tr id="meteo-detail-${ship.code}" class="meteo-detail-row" style="display: none;">
                        <td colspan="7" style="padding: 0;">
                            ${buildMeteoSubTableHtml(parsed, cleanName, effectiveRoute)}
                        </td>
                    </tr>
                `;

                mobileHtml += `
                    <div style="background:#fff; border:1px solid #E2E8F0; border-radius:8px; padding:12px; margin-bottom:10px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <div style="font-weight:bold; color:#1E293B;">[${effectiveRoute}${parsed.navArea ? ' (' + parsed.navArea + ')' : ''}] <span style="color:#0284C7; text-decoration:underline; cursor:pointer;" onclick="handleBoardShipNameClick(event, '${ship.code}')">${cleanName}</span> <span style="font-size:11px; color:#64748B;">(${tonnageText})</span></div>
                            <div>${statusBadge}</div>
                        </div>
                        <div style="font-size:12px; color:#334155; margin-bottom:4px;">${currentDisplay || '관측소 연계 없음'}</div>
                        <div style="font-size:11.5px; color:#64748B;">기준: 풍속 ${wLimit}m/s / ${parsed.sigWaveLimit ? '유의 ' + parsed.sigWaveLimit + 'm' : '파고 2.0m'}</div>
                    </div>
                `;
            }
        } catch (errInner) {
            console.error("선박 렌더링 예외:", errInner);
        }
    });

    const sumTotalEl = document.getElementById('sum-total');
    const sumOkEl = document.getElementById('sum-ok');
    const sumWarnEl = document.getElementById('sum-warn');
    const sumDangerEl = document.getElementById('sum-danger');
    const sumSpecialEl = document.getElementById('sum-special');

    if (sumTotalEl) sumTotalEl.innerText = countTotal;
    if (sumOkEl) sumOkEl.innerText = countOk;
    if (sumWarnEl) sumWarnEl.innerText = countWarn;
    if (sumDangerEl) sumDangerEl.innerText = countDanger;
    if (sumSpecialEl) sumSpecialEl.innerText = countSpecial;

    tbody.innerHTML = rowsHtml || `<tr><td colspan="7" style="text-align:center; padding:20px; color:#94A3B8;">해당 조건에 일치하는 선박이 없습니다.</td></tr>`;
    mobileContainer.innerHTML = mobileHtml || `<div style="text-align:center; padding:20px; color:#94A3B8;">표출할 선박이 없습니다.</div>`;
}

window.filterBoard = (mode, btnEl) => {
    boardFilterMode = mode;
    document.querySelectorAll('.board-filter-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    renderOperationBoard();
};

// ==========================================
// 5. 기상특보 파싱 및 통신 엔진
// ==========================================
function setSeaWarningByLatestFc(seaKey, alertType, fcTimeNum) {
    let prevFc = seaWarningTimestamps[seaKey] || 0;
    if (fcTimeNum >= prevFc) {
        activeSeaWarnings[seaKey] = alertType;
        seaWarningTimestamps[seaKey] = fcTimeNum;
    }
}

function parseKmaWarnRecords(rawText) {
    if (!rawText) return [];
    const lines = rawText.split('\n');
    const records = [];

    lines.forEach(line => {
        const l = line.trim();
        if (!l || l.startsWith('#')) return;
        const cols = l.split(',').map(c => c.trim());
        if (cols.length >= 8) {
            const cmd = cols[8] || '';
            if (cmd.includes('해제') || cmd === '3') return;
            records.push({
                regUpKo: cols[1] || '',
                regId: cols[2] || '',
                regKo: cols[3] || '',
                tmFc: cols[4] || '',
                tmEf: cols[5] || '',
                wrn: cols[6] || '',
                lvl: cols[7] || '',
                cmd: cmd,
                endTime: cols[9] || cols[10] || ''
            });
        }
    });
    return records;
}

function parseWeatherWarnings(rawText) {
    if (!rawText || rawText.includes('AUTH_ERROR') || rawText.includes('SERVICE_ERROR') || rawText.includes('"status" : 401')) return;
    latestRawWarnText = rawText;

    for (let k in activeSeaWarnings) {
        activeSeaWarnings[k] = null;
        seaWarningTimestamps[k] = 0;
    }

    const nowMs = Date.now();
    let maxFcStr = "";
    let maxEfStr = "";

    const mapSeaKeyAndAlert = (fullReg, regKo, wrn, lvl, cmd, tmEfStr, fcTimeNum) => {
        if (!wrn.includes('풍랑') && !wrn.includes('해상')) return;

        let tmEfMs = 0;
        let efHourStr = "15:00";
        if (tmEfStr && tmEfStr.length >= 10) {
            let y = parseInt(tmEfStr.substring(0, 4), 10);
            let m = parseInt(tmEfStr.substring(4, 6), 10) - 1;
            let d = parseInt(tmEfStr.substring(6, 8), 10);
            let h = parseInt(tmEfStr.substring(8, 10), 10);
            let min = tmEfStr.length >= 12 ? parseInt(tmEfStr.substring(10, 12), 10) : 0;
            tmEfMs = new Date(y, m, d, h, min, 0).getTime();
            efHourStr = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        }

        let alertType = '풍랑예비특보';
        let isPurePreWarning = lvl.includes('예비') || cmd === '2' || cmd.includes('예비') || wrn.includes('예비') || regKo.includes('예비');

        if (isPurePreWarning) {
            alertType = '풍랑예비특보';
        } else {
            let isGyeongbo = lvl.includes('경보') || wrn.includes('경보');
            let baseName = isGyeongbo ? '풍랑경보' : '풍랑주의보';
            if (tmEfMs > 0 && nowMs < tmEfMs) alertType = `${baseName}(발효예정 ${efHourStr})`;
            else alertType = `${baseName}(발효중)`;
        }

        if (fullReg.includes('서해남부') && regKo.includes('전남북부')) {
            setSeaWarningByLatestFc('서해남부앞바다(전남북부)', alertType, fcTimeNum);
        } else if (fullReg.includes('서해남부') && regKo.includes('전남중부')) {
            setSeaWarningByLatestFc('서해남부앞바다(전남중부)', alertType, fcTimeNum);
        } else if (fullReg.includes('서해남부') && regKo.includes('전남남부')) {
            setSeaWarningByLatestFc('서해남부앞바다(전남남부)', alertType, fcTimeNum);
        } else if (fullReg.includes('서해남부') && regKo.includes('북쪽안쪽먼바다')) {
            setSeaWarningByLatestFc('서해남부북쪽안쪽먼바다', alertType, fcTimeNum);
        } else if (fullReg.includes('서해남부') && regKo.includes('남쪽안쪽먼바다')) {
            setSeaWarningByLatestFc('서해남부남쪽안쪽먼바다', alertType, fcTimeNum);
        } else if (fullReg.includes('남해서부') && regKo.includes('서쪽먼바다')) {
            setSeaWarningByLatestFc('남해서부서쪽먼바다', alertType, fcTimeNum);
        } else if (fullReg.includes('제주도') && regKo.includes('북부앞바다')) {
            setSeaWarningByLatestFc('제주도북부앞바다', alertType, fcTimeNum);
        }
    };

    const csvRecords = parseKmaWarnRecords(rawText);
    if (csvRecords.length > 0) {
        csvRecords.forEach(rec => {
            const regUpKo = rec.regUpKo.replace(/\s/g, '');
            const regKo = rec.regKo.replace(/\s/g, '');
            const fullReg = regUpKo + regKo;
            const wrn = rec.wrn.replace(/\s/g, '');
            const lvl = rec.lvl.replace(/\s/g, '');
            const cmd = rec.cmd.replace(/\s/g, '');
            const tmEfStr = rec.tmEf.replace(/\D/g, '');
            const fcDigits = rec.tmFc.replace(/\D/g, '').substring(0, 12);
            const efDigits = tmEfStr.substring(0, 12);
            const fcTimeNum = parseInt(fcDigits || '0', 10) || 0;

            if (fcDigits.length >= 12 && fcDigits >= maxFcStr) {
                maxFcStr = fcDigits;
                if (efDigits.length >= 12) maxEfStr = efDigits;
            }

            mapSeaKeyAndAlert(fullReg, regKo, wrn, lvl, cmd, tmEfStr, fcTimeNum);
        });
        if (maxFcStr) latestWarnTmFc = maxFcStr;
        if (maxEfStr) latestWarnTmEf = maxEfStr;
        return;
    }

    try {
        let data = JSON.parse(rawText);
        let items = Array.isArray(data) ? data : (data.items || data.result || []);
        items.forEach(item => {
            let regUpKo = String(item.REG_UP_KO || '').replace(/\s/g, '');
            let regKo = String(item.REG_KO || item.REG_NAME || '').replace(/\s/g, '');
            let fullReg = regUpKo + regKo;
            let wrn = String(item.WRN || '').replace(/\s/g, '');
            let lvl = String(item.LVL || '').replace(/\s/g, '');
            let cmd = String(item.CMD || '').replace(/\s/g, '');
            let tmEfStr = String(item.TM_EF || '').replace(/\D/g, '');
            let fcDigits = String(item.TM_FC || '0').replace(/\D/g, '').substring(0, 12);
            let efDigits = tmEfStr.substring(0, 12);
            let fcTimeNum = parseInt(fcDigits, 10) || 0;

            if (fcDigits.length >= 12 && fcDigits >= maxFcStr) {
                maxFcStr = fcDigits;
                if (efDigits.length >= 12) maxEfStr = efDigits;
            }
            if (cmd.includes('해제') || cmd === '3') return;

            mapSeaKeyAndAlert(fullReg, regKo, wrn, lvl, cmd, tmEfStr, fcTimeNum);
        });
        if (maxFcStr) latestWarnTmFc = maxFcStr;
        if (maxEfStr) latestWarnTmEf = maxEfStr;
    } catch (e) {}
}

function formatWarnTimestampKo(tmStr) {
    const digits = String(tmStr || '').replace(/\D/g, '');
    if (digits.length < 12) return '-';
    const yyyy = digits.substring(0, 4);
    const mm = digits.substring(4, 6);
    const dd = digits.substring(6, 8);
    const hh = digits.substring(8, 10);
    const min = digits.substring(10, 12);
    const dateObj = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const dayName = days[dateObj.getDay()] || '';
    return `${yyyy}년 ${mm}월 ${dd}일(${dayName}) ${hh}:${min}`;
}

function formatShortWarnTime(tmStr) {
    const digits = String(tmStr || '').replace(/\D/g, '');
    if (digits.length < 10) return '-';
    const mm = digits.substring(4, 6);
    const dd = digits.substring(6, 8);
    const hh = digits.substring(8, 10);
    const min = digits.length >= 12 ? digits.substring(10, 12) : '00';
    return `${mm}-${dd} ${hh}:${min}`;
}

function buildWeatherNuriSummaryHtml(rawText) {
    const records = parseKmaWarnRecords(rawText);
    if (records.length === 0) {
        return `<div style="padding:20px; text-align:center; color:#64748B;">현재 발효 중인 기상특보가 없거나 통보문을 수신 중입니다.</div>`;
    }

    let mainPair = null;
    let anyPair = null;

    records.forEach(r => {
        const isPre = r.lvl.includes('예비') || r.cmd.includes('예비') || r.cmd === '2';
        if (!anyPair || r.tmFc >= anyPair.tmFc) {
            anyPair = { tmFc: r.tmFc, tmEf: r.tmEf };
        }
        if (!isPre) {
            if (!mainPair || r.tmFc >= mainPair.tmFc) {
                mainPair = { tmFc: r.tmFc, tmEf: r.tmEf };
            }
        }
    });

    const activePair = mainPair || anyPair || { tmFc: '', tmEf: '' };

    const normalGroups = {};
    const pyungsuList = [];
    const yeonanList = [];

    records.forEach(r => {
        const isPre = r.lvl.includes('예비') || r.cmd.includes('예비') || r.cmd === '2';
        const title = isPre ? `${r.wrn}예비특보` : `${r.wrn}${r.lvl}`;
        const areaFull = (r.regUpKo && r.regUpKo !== '해상' && !r.regKo.includes(r.regUpKo))
            ? `${r.regUpKo}(${r.regKo})`
            : r.regKo;

        if (r.regKo.includes('평수구역')) {
            pyungsuList.push(`o ${r.regKo} ${title} 발표`);
        } else if (r.regKo.includes('연안바다')) {
            yeonanList.push(`o ${r.regKo} ${title} 발표`);
        } else {
            if (!normalGroups[title]) normalGroups[title] = [];
            if (!normalGroups[title].includes(areaFull)) {
                normalGroups[title].push(areaFull);
            }
        }
    });

    let bodyLinesHtml = '';
    Object.keys(normalGroups).forEach(title => {
        bodyLinesHtml += `<div style="margin-bottom:10px; line-height:1.6;"><strong>o ${title}</strong> : ${normalGroups[title].join(', ')}</div>`;
    });

    if (pyungsuList.length > 0) {
        bodyLinesHtml += `<div style="margin-top:14px; margin-bottom:4px; font-weight:bold; color:#0F172A;">&lt;특정관리해역 평수구역 특보사항&gt;</div>`;
        pyungsuList.forEach(txt => {
            bodyLinesHtml += `<div style="line-height:1.6; color:#334155;">${txt}</div>`;
        });
    }

    if (yeonanList.length > 0) {
        bodyLinesHtml += `<div style="margin-top:14px; margin-bottom:4px; font-weight:bold; color:#0F172A;">&lt;특정관리해역 연안바다 특보사항&gt;</div>`;
        yeonanList.forEach(txt => {
            bodyLinesHtml += `<div style="line-height:1.6; color:#334155;">${txt}</div>`;
        });
    }

    return `
        <div style="font-size:13px; color:#1E293B; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #E2E8F0;">
            <div><strong>발표시각</strong> : ${formatWarnTimestampKo(activePair.tmFc)}</div>
            <div style="margin-top:3px;"><strong>발효시각</strong> : ${formatWarnTimestampKo(activePair.tmEf)} 이후</div>
        </div>
        <div style="background:#FFFFFF; border:1px solid #CBD5E1; border-radius:6px; padding:14px; max-height:310px; overflow-y:auto; font-size:13.5px; color:#1E293B;">
            ${bodyLinesHtml || '<div style="color:#64748B;">발효 중인 특보 내역이 없습니다.</div>'}
        </div>
    `;
}

function buildWeatherDetailTableHtml(rawText) {
    const records = parseKmaWarnRecords(rawText);
    if (!records || records.length === 0) {
        return `<div style="padding:14px; text-align:center; color:#64748B; font-size:12.5px;">표시할 특보 상세내역이 없습니다.</div>`;
    }

    let rowsHtml = '';
    records.forEach(r => {
        const isPre = r.lvl.includes('예비') || r.cmd.includes('예비') || r.cmd === '2';
        const levelText = isPre ? '예비특보' : (r.lvl || '-');
        const areaFull = (r.regUpKo && r.regUpKo !== '해상' && !r.regKo.includes(r.regUpKo))
            ? `${r.regUpKo}(${r.regKo})`
            : (r.regKo || '-');

        let rowBg = '#FFFFFF';
        let badgeBg = '#E0F2FE';
        let badgeColor = '#0369A1';
        if (levelText.includes('경보')) {
            rowBg = '#FEF2F2';
            badgeBg = '#FEE2E2';
            badgeColor = '#B91C1C';
        } else if (levelText.includes('예비')) {
            rowBg = '#FFFBEB';
            badgeBg = '#FEF3C7';
            badgeColor = '#B45309';
        } else if (levelText.includes('주의')) {
            rowBg = '#F0FDF4';
            badgeBg = '#DCFCE7';
            badgeColor = '#15803D';
        }

        const endStr = r.endTime && !/^\d+$/.test(r.endTime) ? r.endTime : (r.endTime ? formatShortWarnTime(r.endTime) : '-');

        rowsHtml += `
            <tr style="background:${rowBg};">
                <td style="padding:8px 10px; border-bottom:1px solid #E2E8F0; text-align:center; font-weight:bold; color:#0F172A;">${r.wrn || '-'}</td>
                <td style="padding:8px 10px; border-bottom:1px solid #E2E8F0; text-align:center;">
                    <span style="display:inline-block; padding:2px 8px; border-radius:999px; font-size:11.5px; font-weight:bold; background:${badgeBg}; color:${badgeColor};">${levelText}</span>
                </td>
                <td style="padding:8px 10px; border-bottom:1px solid #E2E8F0; color:#1E293B; line-height:1.45;">${areaFull}</td>
                <td style="padding:8px 10px; border-bottom:1px solid #E2E8F0; text-align:center; white-space:nowrap; color:#475569;">${formatShortWarnTime(r.tmFc)}</td>
                <td style="padding:8px 10px; border-bottom:1px solid #E2E8F0; text-align:center; white-space:nowrap; color:#475569;">${formatShortWarnTime(r.tmEf)}</td>
                <td style="padding:8px 10px; border-bottom:1px solid #E2E8F0; text-align:center; white-space:nowrap; color:#64748B;">${endStr}</td>
            </tr>
        `;
    });

    return `
        <div style="margin-top:16px; background:#fff; border:1px solid #CBD5E1; border-radius:8px; padding:12px 14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <span style="font-size:14px; font-weight:bold; color:#0F172A;">📋 특보 상세내역 보기</span>
                <span style="font-size:11.5px; color:#64748B;">총 ${records.length}건</span>
            </div>
            <div style="max-height:260px; overflow-y:auto; border:1px solid #E2E8F0; border-radius:6px;">
                <table style="width:100%; border-collapse:collapse; font-size:12.5px;">
                    <thead>
                        <tr style="background:#F1F5F9; color:#334155; position:sticky; top:0; z-index:1;">
                            <th style="padding:8px 10px; border-bottom:2px solid #CBD5E1; width:10%;">특보</th>
                            <th style="padding:8px 10px; border-bottom:2px solid #CBD5E1; width:12%;">수준</th>
                            <th style="padding:8px 10px; border-bottom:2px solid #CBD5E1; text-align:left;">해당지역</th>
                            <th style="padding:8px 10px; border-bottom:2px solid #CBD5E1; width:13%;">발표시각</th>
                            <th style="padding:8px 10px; border-bottom:2px solid #CBD5E1; width:13%;">발효시각</th>
                            <th style="padding:8px 10px; border-bottom:2px solid #CBD5E1; width:14%;">해제예고</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

window.renderFallbackWarningSvgMap = function(imgEl) {
    if (!imgEl || !imgEl.parentElement) return;
    const container = imgEl.parentElement;
    imgEl.style.display = 'none';

    const getSeaStyle = (seaKey) => {
        const st = activeSeaWarnings[seaKey] || '';
        if (st.includes('경보')) return { fill: 'url(#hatch-cyan)', label: '경보', color: '#0369A1' };
        if (st.includes('주의보')) return { fill: '#38BDF8', label: '주의보', color: '#0284C7' };
        if (st.includes('예비')) return { fill: '#BAE6FD', label: '예비', color: '#0369A1' };
        return { fill: '#F8FAFC', label: '-', color: '#64748B' };
    };

    const sNorthFar = getSeaStyle('서해남부북쪽안쪽먼바다');
    const sSouthFar = getSeaStyle('서해남부남쪽안쪽먼바다');
    const sFrontN   = getSeaStyle('서해남부앞바다(전남북부)');
    const sFrontC   = getSeaStyle('서해남부앞바다(전남중부)');
    const sFrontS   = getSeaStyle('서해남부앞바다(전남남부)');
    const sSouthW   = getSeaStyle('남해서부서쪽먼바다');
    const sJejuN    = getSeaStyle('제주도북부앞바다');

    const svgWrap = document.createElement('div');
    svgWrap.innerHTML = `
        <svg viewBox="0 0 340 330" style="width:100%; max-width:360px; border:1px solid #CBD5E1; border-radius:6px; background:#E2E8F0;">
            <defs>
                <pattern id="hatch-cyan" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                    <rect width="8" height="8" fill="#67E8F9"/>
                    <line x1="0" y1="0" x2="0" y2="8" stroke="#0284C7" stroke-width="2.5"/>
                </pattern>
            </defs>
            <rect x="10" y="15" width="115" height="85" fill="${sNorthFar.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="67" y="52" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">서해남부북쪽</text>
            <text x="67" y="65" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">안쪽먼바다</text>
            <text x="67" y="80" font-size="10" font-weight="bold" text-anchor="middle" fill="${sNorthFar.color}">[${sNorthFar.label}]</text>

            <rect x="10" y="100" width="115" height="95" fill="${sSouthFar.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="67" y="140" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">서해남부남쪽</text>
            <text x="67" y="153" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">안쪽먼바다</text>
            <text x="67" y="168" font-size="10" font-weight="bold" text-anchor="middle" fill="${sSouthFar.color}">[${sSouthFar.label}]</text>

            <rect x="125" y="15" width="95" height="55" fill="${sFrontN.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="172" y="40" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">전남북부앞바다</text>
            <text x="172" y="54" font-size="10" font-weight="bold" text-anchor="middle" fill="${sFrontN.color}">[${sFrontN.label}]</text>

            <rect x="125" y="70" width="95" height="65" fill="${sFrontC.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="172" y="98" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">전남중부앞바다</text>
            <text x="172" y="112" font-size="10" font-weight="bold" text-anchor="middle" fill="${sFrontC.color}">[${sFrontC.label}]</text>

            <rect x="125" y="135" width="95" height="60" fill="${sFrontS.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="172" y="162" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">전남남부앞바다</text>
            <text x="172" y="176" font-size="10" font-weight="bold" text-anchor="middle" fill="${sFrontS.color}">[${sFrontS.label}]</text>

            <rect x="125" y="195" width="135" height="60" fill="${sSouthW.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="192" y="222" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">남해서부서쪽먼바다</text>
            <text x="192" y="236" font-size="10" font-weight="bold" text-anchor="middle" fill="${sSouthW.color}">[${sSouthW.label}]</text>

            <rect x="125" y="255" width="135" height="55" fill="${sJejuN.fill}" stroke="#334155" stroke-width="1.2"/>
            <text x="192" y="280" font-size="10" font-weight="bold" text-anchor="middle" fill="#0F172A">제주도북부앞바다</text>
            <text x="192" y="294" font-size="10" font-weight="bold" text-anchor="middle" fill="${sJejuN.color}">[${sJejuN.label}]</text>

            <polygon points="220,15 330,15 330,195 220,195 232,140 225,85" fill="#F1F5F9" stroke="#475569" stroke-width="1.2"/>
            <text x="280" y="105" font-size="11" font-weight="bold" text-anchor="middle" fill="#334155">전라남도</text>
            <text x="280" y="122" font-size="9.5" text-anchor="middle" fill="#64748B">(목포·신안·진도)</text>

            <rect x="12" y="268" width="102" height="44" rx="4" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1"/>
            <rect x="18" y="275" width="12" height="10" fill="#38BDF8" stroke="#334155" stroke-width="0.6"/>
            <text x="35" y="284" font-size="9.5" font-weight="bold" fill="#1E293B">풍랑주의보</text>
            <rect x="18" y="292" width="12" height="10" fill="url(#hatch-cyan)" stroke="#334155" stroke-width="0.6"/>
            <text x="35" y="301" font-size="9.5" font-weight:bold" fill="#1E293B">풍랑경보(빗금)</text>
        </svg>
    `;
    container.appendChild(svgWrap);
};

async function fetchWithTimeout(url, options = {}, timeout = 20000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(new Error("REQUEST_TIMEOUT")), timeout);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal, cache: 'no-store' });
        clearTimeout(id);
        return response;
    } catch (error) {
        clearTimeout(id);
        throw error;
    }
}

async function fetchKmaApi(type, authKey, timeoutMs = 20000, extraQuery = '') {
    try {
        const url = `/api/kma?type=${type}&authKey=${encodeURIComponent(authKey)}${extraQuery}&_t=${Date.now()}`;
        const response = await fetchWithTimeout(url, {}, timeoutMs);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const contentType = response.headers.get('content-type') || '';
        const buffer = await response.arrayBuffer();
        let text = "";
        if (contentType.includes('utf-8')) {
            text = new TextDecoder('utf-8').decode(buffer);
        } else {
            try {
                text = new TextDecoder('euc-kr').decode(buffer);
            } catch (decErr) {
                text = new TextDecoder('utf-8').decode(buffer);
            }
        }

        const trimmed = (text || '').trim();
        if (
            trimmed.length > 5 &&
            !trimmed.startsWith("FETCH_ERROR") &&
            !trimmed.includes("AUTH_ERROR") &&
            !trimmed.includes("SERVICE_ERROR") &&
            !trimmed.includes("502 Bad Gateway") &&
            !trimmed.includes("504 Gateway Timeout") &&
            !trimmed.startsWith("<!DOCTYPE html") &&
            !trimmed.startsWith("<html")
        ) {
            return text;
        }
        throw new Error("유효하지 않은 응답");
    } catch (err) {
        console.warn(`[KMA ${type} 실패]:`, err.message || err);
        return null;
    }
}

function parseSeaObsTextData(blockText, latestTsByKey = {}) {
    if (!blockText) return 0;
    const targetSeaObs = [
        { id: '22500', key: '조도파고' },
        { id: '22481', key: '맹골수도파고' },
        { id: '22449', key: '진도파고' },
        { id: '22453', key: '제주항파고' },
        { id: '22949', key: '낙월도파고' },
        { id: '22475', key: '영광파고' },
        { id: '959',   key: '해수서파고' }
    ];

    let count = 0;
    const lines = blockText.split('\n');
    lines.forEach(line => {
        line = line.trim();
        if (!line || line.startsWith('#')) return;
        const cols = line.includes(',') ? line.split(',').map(c => c.trim()) : line.split(/\s+/);
        if (cols.length < 9) return;

        const tmStr = cols[1] || '';
        const timeOnly = tmStr.length >= 12 ? `${tmStr.substring(8,10)}:${tmStr.substring(10,12)}` : '최신';
        const stnId = cols[2];

        targetSeaObs.forEach(tb => {
            if (stnId === tb.id && latestBuoyData[tb.key]) {
                let rawWh = parseFloat(cols[6]);
                let rawWd = parseFloat(cols[7]);
                let rawWs = parseFloat(cols[8]);

                let wVal = (!isNaN(rawWs) && rawWs >= 0 && rawWs < 50.0) ? rawWs.toFixed(1) : '-';
                let dVal = (!isNaN(rawWd) && rawWd >= 0 && rawWd <= 360) ? degToDirection(rawWd) : '-';
                let whVal = (!isNaN(rawWh) && rawWh >= 0.0 && rawWh <= 15.0) ? rawWh.toFixed(1) : '-';

                if (wVal !== '-' || whVal !== '-') {
                    upsertStationHistory(tb.key, {
                        sortKey: tmStr,
                        time: timeOnly,
                        wind: wVal,
                        windDir: dVal,
                        sigWave: whVal,
                        maxWave: '-'
                    });
                }

                if (!latestTsByKey[tb.key] || tmStr >= latestTsByKey[tb.key]) {
                    latestTsByKey[tb.key] = tmStr;
                    if (latestBuoyData[tb.key].wind !== null && wVal !== '-') {
                        latestBuoyData[tb.key].wind = wVal;
                        if (dVal !== '-') latestBuoyData[tb.key].windDir = dVal;
                        count++;
                    }
                    if (whVal !== '-') {
                        latestBuoyData[tb.key].sigWave = whVal;
                        if (latestBuoyData[tb.key].wind === null || wVal === '-') count++;
                    }
                }
            }
        });
    });

    return count;
}

function parseAwsTextData(textAws) {
    if (!textAws) return 0;
    const awsLines = textAws.split('\n');
    const awsIdToKey = {};
    for (let k in latestBuoyData) {
        if (latestBuoyData[k].type === 'aws' && latestBuoyData[k].stnId) {
            awsIdToKey[String(latestBuoyData[k].stnId)] = k;
        }
    }

    let latestAwsTsByKey = {};
    let count = 0;

    awsLines.forEach(line => {
        line = line.trim();
        if (!line || line.startsWith('#')) return;
        const cols = line.split(/[\s,]+/).filter(Boolean);
        if (cols.length < 4) return;

        const stnId = String(cols[1]);
        const targetKey = awsIdToKey[stnId];
        if (!targetKey) return;

        const tmStr = cols[0] || '';
        const timeOnly = tmStr.length >= 12 ? `${tmStr.substring(8,10)}:${tmStr.substring(10,12)}` : '최신';

        const wd1 = parseFloat(cols[2]);
        const ws1 = parseFloat(cols[3]);
        const wss = cols.length >= 6 ? parseFloat(cols[5]) : -99;
        const wd10 = cols.length >= 8 ? parseFloat(cols[6]) : -99;
        const ws10 = cols.length >= 8 ? parseFloat(cols[7]) : -99;

        const finalWs = (!isNaN(ws10) && ws10 >= 0 && ws10 < 100) ? ws10 : ws1;
        const finalWd = (!isNaN(wd10) && wd10 >= 0 && wd10 <= 360) ? wd10 : wd1;
        let finalGust = (!isNaN(wss) && wss >= 0 && wss < 120) ? wss : NaN;
        if (!isNaN(finalGust) && !isNaN(finalWs) && finalGust < finalWs) finalGust = finalWs;

        if (!isNaN(finalWs) && finalWs >= 0 && finalWs < 100) {
            const wStr = finalWs.toFixed(1);
            const gStr = !isNaN(finalGust) ? finalGust.toFixed(1) : '-';
            const dStr = (!isNaN(finalWd) && finalWd >= 0 && finalWd <= 360) ? degToDirection(finalWd) : '-';

            upsertStationHistory(targetKey, {
                sortKey: tmStr,
                time: timeOnly,
                wind: wStr,
                gust: gStr,
                windDir: dStr,
                sigWave: null,
                maxWave: null
            });

            if (!latestAwsTsByKey[targetKey] || tmStr >= latestAwsTsByKey[targetKey]) {
                latestAwsTsByKey[targetKey] = tmStr;
                latestBuoyData[targetKey].wind = wStr;
                if (gStr !== '-') latestBuoyData[targetKey].gust = gStr;
                if (dStr !== '-') latestBuoyData[targetKey].windDir = dStr;
                count++;
            }
        }
    });

    return count;
}

window.fetchWeatherRealtime = async (isAuto = false) => {
    let authKey = localStorage.getItem("kma_apihub_authkey") || DEFAULT_KMA_AUTHKEY;
    const recvEl = document.getElementById('weather-last-updated');
    if (recvEl) recvEl.innerText = `📡 수신 중...`;

    let nmpntKey = localStorage.getItem("nmpnt_service_key") || DEFAULT_NMPNT_KEY;
    let khoaKey = localStorage.getItem("khoa_api_key") || DEFAULT_KHOA_KEY;

    const nowMs = Date.now();
    const shouldFetchNmpnt = (!isAuto) || (nowMs - lastNmpntFetchMs >= 10 * 60 * 1000);

    let updatedCount = 0;
    let latestTsByKey = {};

    const updateStatusText = () => {
        if (recvEl && updatedCount > 0) {
            recvEl.innerText = `📡 [실시간] ${new Date().toLocaleTimeString()} (${updatedCount}개소 연동)`;
        }
    };

    const pAws = fetchKmaApi("aws_now", authKey, 20000).then(textAwsNow => {
        if (textAwsNow) {
            const c = parseAwsTextData(textAwsNow);
            if (c > 0) {
                updatedCount += c;
                saveStationHistoryCache();
                updateStatusText();
                renderOperationBoard();
            }
        }
    }).catch(() => {});

    const pBuoy = fetchKmaApi("buoy", authKey, 20000).then(textBuoy => {
        if (!textBuoy) return;
        const targetBuoys = [
            { id: '22183', key: '신안' },
            { id: '22184', key: '추자도' },
            { id: '22102', key: '칠발도' },
            { id: '22298', key: '홍도' },
            { id: '22297', key: '가거도' },
            { id: '22193', key: '흑산도' },
            { id: '22500', key: '조도파고' },
            { id: '22481', key: '맹골수도파고' },
            { id: '22449', key: '진도파고' },
            { id: '22453', key: '제주항파고' },
            { id: '22949', key: '낙월도파고' },
            { id: '22475', key: '영광파고' },
            { id: '959',   key: '해수서파고' }
        ];

        ['조도파고', '맹골수도파고', '진도파고', '제주항파고', '낙월도파고', '영광파고'].forEach(wbKey => {
            if (Array.isArray(stationHistoryMap[wbKey])) {
                stationHistoryMap[wbKey] = stationHistoryMap[wbKey].filter(h => parseFloat(h.sigWave) > 0);
            }
        });

        const parseBuoy2Block = (blockText) => {
            if (!blockText || blockText.includes('UNAUTHORIZED') || blockText.includes('DENIED') || blockText.includes('ERROR')) return;
            const lines = blockText.split('\n');
            let idxTm = 0, idxStn = 1, idxWd = 2, idxWs1 = 3, idxGst1 = 4, idxWd2 = 5, idxWs2 = 6, idxGst2 = 7, idxMaxWh = 12, idxSigWh = 13;

            for (let rawL of lines) {
                let l = rawL.trim();
                if (l.startsWith('#') && l.includes('STN') && l.includes('WH_MAX')) {
                    let hCols = l.replace(/^#+\s*/, '').split(/[\s,]+/).filter(Boolean);
                    let fTm = hCols.indexOf('TM');
                    let fStn = hCols.indexOf('STN');
                    let fWd1 = hCols.indexOf('WD1');
                    let fWs1 = hCols.indexOf('WS1');
                    let fGst1 = hCols.indexOf('WS1_GST');
                    let fWd2 = hCols.indexOf('WD2');
                    let fWs2 = hCols.indexOf('WS2');
                    let fGst2 = hCols.indexOf('WS2_GST');
                    let fMax = hCols.indexOf('WH_MAX');
                    let fSig = hCols.indexOf('WH_SIG');
                    if (fTm >= 0) idxTm = fTm;
                    if (fStn >= 0) idxStn = fStn;
                    if (fWd1 >= 0) idxWd = fWd1;
                    if (fWs1 >= 0) idxWs1 = fWs1;
                    if (fGst1 >= 0) idxGst1 = fGst1;
                    if (fWd2 >= 0) idxWd2 = fWd2;
                    if (fWs2 >= 0) idxWs2 = fWs2;
                    if (fGst2 >= 0) idxGst2 = fGst2;
                    if (fMax >= 0) idxMaxWh = fMax;
                    if (fSig >= 0) idxSigWh = fSig;
                    break;
                }
            }

            const isValidWind = (v) => !isNaN(v) && v >= 0 && v < 50.0;
            const isValidGust = (v) => !isNaN(v) && v >= 0 && v < 120.0;

            lines.forEach(line => {
                line = line.trim();
                if (!line || line.startsWith('#')) return;
                const cols = line.includes(',') ? line.split(',').map(c => c.trim()) : line.split(/\s+/);
                if (cols.length <= idxSigWh) return;

                const tmStr = cols[idxTm] || '';
                const timeOnly = tmStr.length >= 12 ? `${tmStr.substring(8,10)}:${tmStr.substring(10,12)}` : '최신';
                const stnId = cols[idxStn];

                targetBuoys.forEach(tb => {
                    if (stnId === tb.id && latestBuoyData[tb.key]) {
                        const isWaveOnly = latestBuoyData[tb.key].type === 'wavebuoy';
                        const isMarineBuoy = latestBuoyData[tb.key].type === 'buoy';

                        let rawWd1 = parseFloat(cols[idxWd]);
                        let rawWd2 = cols.length > idxWd2 ? parseFloat(cols[idxWd2]) : NaN;
                        let rawWs1 = parseFloat(cols[idxWs1]);
                        let rawWs2 = cols.length > idxWs2 ? parseFloat(cols[idxWs2]) : NaN;
                        let rawGst1 = cols.length > idxGst1 ? parseFloat(cols[idxGst1]) : NaN;
                        let rawGst2 = cols.length > idxGst2 ? parseFloat(cols[idxGst2]) : NaN;

                        let useWs = !isWaveOnly && isValidWind(rawWs1) ? rawWs1 : (!isWaveOnly && isValidWind(rawWs2) ? rawWs2 : NaN);
                        let useWd = !isWaveOnly && (!isNaN(rawWd1) && rawWd1 >= 0 && rawWd1 <= 360)
                            ? rawWd1
                            : (!isWaveOnly && !isNaN(rawWd2) && rawWd2 >= 0 && rawWd2 <= 360 ? rawWd2 : NaN);

                        let useGst = isValidGust(rawGst1) ? rawGst1 : (isValidGust(rawGst2) ? rawGst2 : NaN);

                        let rawMaxWh = parseFloat(cols[idxMaxWh]);
                        let rawSigWh = parseFloat(cols[idxSigWh]);

                        let wVal = isValidWind(useWs) ? useWs.toFixed(1) : '-';
                        let gVal = '-';
                        if (isMarineBuoy && isValidGust(useGst)) {
                            const adjGst = (isValidWind(useWs) && useGst < useWs) ? useWs : useGst;
                            gVal = adjGst.toFixed(1);
                        }

                        let dVal = !isNaN(useWd) ? degToDirection(useWd) : '-';
                        let whVal = (!isNaN(rawSigWh) && rawSigWh >= 0.0 && rawSigWh <= 15.0) ? rawSigWh.toFixed(1) : '-';
                        let maxWhVal = (!isNaN(rawMaxWh) && rawMaxWh >= 0.0 && rawMaxWh <= 25.0) ? rawMaxWh.toFixed(1) : '-';

                        if (wVal !== '-' || gVal !== '-' || whVal !== '-') {
                            upsertStationHistory(tb.key, {
                                sortKey: tmStr,
                                time: timeOnly,
                                wind: wVal,
                                gust: isMarineBuoy ? gVal : '-',
                                windDir: dVal,
                                sigWave: whVal,
                                maxWave: maxWhVal
                            });
                        }

                        if (!latestTsByKey[tb.key] || tmStr >= latestTsByKey[tb.key]) {
                            latestTsByKey[tb.key] = tmStr;
                            if (!isWaveOnly && latestBuoyData[tb.key].wind !== null && wVal !== '-') {
                                latestBuoyData[tb.key].wind = wVal;
                                if (dVal !== '-') latestBuoyData[tb.key].windDir = dVal;
                                updatedCount++;
                            }
                            if (isMarineBuoy) {
                                latestBuoyData[tb.key].gust = gVal;
                            }
                            if (whVal !== '-') {
                                latestBuoyData[tb.key].sigWave = whVal;
                                if (isWaveOnly || latestBuoyData[tb.key].wind === null || wVal === '-') updatedCount++;
                            }
                            if (maxWhVal !== '-') {
                                latestBuoyData[tb.key].maxWave = maxWhVal;
                            }
                        }
                    }
                });
            });
        };

        if (textBuoy.includes('===BUOY2_START===')) {
            const parts = textBuoy.split('===SEAOBS_START===');
            parseBuoy2Block(parts[0].replace('===BUOY2_START===', ''));
            updatedCount += parseSeaObsTextData(parts[1] || '', latestTsByKey);
        } else {
            updatedCount += parseSeaObsTextData(textBuoy, latestTsByKey);
        }

        saveStationHistoryCache();
        updateStatusText();
        renderOperationBoard();
    }).catch(() => {});

    const pWarn = fetchKmaApi("warn", authKey, 20000).then(textWarn => {
        if (textWarn) {
            parseWeatherWarnings(textWarn);
            renderOperationBoard();
        }
    }).catch(() => {});

    const pNmpnt = shouldFetchNmpnt
        ? fetchWithTimeout(`/api/nmpnt?serviceKey=${encodeURIComponent(nmpntKey)}&_t=${nowMs}`, {}, 15000)
            .then(r => r.json())
            .then(dataNmpnt => {
                const nmpntRaw = dataNmpnt?.result?.recordset || dataNmpnt?.recordset || dataNmpnt?.response?.body?.items?.item || dataNmpnt?.items || null;
                if (!nmpntRaw) return;
                lastNmpntFetchMs = nowMs;
                const records = Array.isArray(nmpntRaw) ? nmpntRaw : [nmpntRaw];
                const kstNow = new Date(nowMs + 9 * 60 * 60 * 1000);
                const flooredMin = String(Math.floor(kstNow.getUTCMinutes() / 10) * 10).padStart(2, '0');
                const yyyyMMddHH = kstNow.toISOString().replace(/\D/g, '').substring(0, 10);
                const slotSortKey = `${yyyyMMddHH}${flooredMin}`;
                const slotTime = `${yyyyMMddHH.substring(8,10)}:${flooredMin}`;
                let latestNmpntTsByKey = {};

                records.forEach(item => {
                    const code = String(item.MMSI_CODE || item.OBS_CD || item.stnId || '').trim();
                    const name = String(item.MMSI_NM || item.OBS_NM || item.stnNm || '').trim();
                    const ws = parseFloat(item.WIND_SPEED ?? item.WSPD ?? item.ws);
                    const wd = parseFloat(item.WIND_DIRECT ?? item.WDIR ?? item.wd);
                    let tmStr = String(item.RECORD_TIME || item.OBS_TIME || item.TIME || item.REG_DATE || item.REG_DT || item.TM || '');
                    let digits = tmStr.replace(/\D/g, '');
                    let sortKey = digits.length >= 12 ? digits.substring(0, 12) : slotSortKey;
                    let timeOnly = tmStr.length >= 16 ? tmStr.substring(11, 16) : (digits.length >= 12 ? `${digits.substring(8,10)}:${digits.substring(10,12)}` : slotTime);

                    if (!isNaN(ws) && ws >= 0 && ws < 60) {
                        const dirStr = (!isNaN(wd) && wd >= 0 && wd <= 360) ? degToDirection(wd) : '-';
                        const formattedWs = ws.toFixed(1);
                        let targetKey = null;
                        if (code === '1079001' || name.includes('안좌')) targetKey = '안좌';
                        else if (code === '1079008' || name.includes('외달')) targetKey = '외달도';
                        else if (code === '1079003' || (name.includes('가거') && name.includes('등대'))) targetKey = '가거도등대';
                        else if (code === '1079002' || (name.includes('홍도') && name.includes('등대'))) targetKey = '홍도등대';
                        else if (code === '1079005' || code === '1079004' || name.includes('하조도')) targetKey = '하조도';
                        else if (code === '1079007' || name.includes('계마')) targetKey = '계마항';

                        if (targetKey && latestBuoyData[targetKey]) {
                            upsertStationHistory(targetKey, { sortKey, time: timeOnly, wind: formattedWs, windDir: dirStr, sigWave: null, maxWave: null });
                            if (!latestNmpntTsByKey[targetKey] || sortKey >= latestNmpntTsByKey[targetKey]) {
                                latestNmpntTsByKey[targetKey] = sortKey;
                                latestBuoyData[targetKey].wind = formattedWs;
                                if (dirStr !== '-') latestBuoyData[targetKey].windDir = dirStr;
                                updatedCount++;
                            }
                        }
                    }
                });
                saveStationHistoryCache();
                updateStatusText();
                renderOperationBoard();
            }).catch(() => {})
        : Promise.resolve();

    const khoaTargets = [
        { code: 'KG_0025', key: '추자조사원' },
        { code: 'IE_0061', key: '가거초조사원' },
        { code: 'DT_0065', key: '향화도조위' },
        { code: 'DT_0094', key: '서거차조위' },
        { code: 'TW_0080', key: '우이도조사원' },
        { code: 'DT_0028', key: '진도조위' }
    ];

    const pKhoaList = khoaTargets.map(kt =>
        fetchWithTimeout(`/api/khoa?serviceKey=${encodeURIComponent(khoaKey)}&obsCode=${kt.code}&_t=${nowMs}`, {}, 12000)
            .then(r => r.json())
            .then(resObj => {
                if (!resObj || !resObj.result || !resObj.result.data) return;
                const kData = resObj.result.data;
                const targetKey = kt.key;
                let hasAnyData = false;

                const kstNow = new Date(nowMs + 9 * 60 * 60 * 1000);
                const flooredMin = String(Math.floor(kstNow.getUTCMinutes() / 10) * 10).padStart(2, '0');
                const yyyyMMddHH = kstNow.toISOString().replace(/\D/g, '').substring(0, 10);
                const fallbackSortKey = `${yyyyMMddHH}${flooredMin}`;
                const fallbackTime = `${yyyyMMddHH.substring(8,10)}:${flooredMin}`;

                const ws = parseFloat(kData.wind_speed);
                const wd = parseFloat(kData.wind_dir);
                let latestWStr = '-', latestDStr = '-', latestSigStr = '-', latestMaxStr = '-';

                if (!isNaN(ws) && ws >= 0 && ws < 80) {
                    latestWStr = ws.toFixed(1);
                    latestDStr = (!isNaN(wd) && wd >= 0) ? degToDirection(wd) : '-';
                    latestBuoyData[targetKey].wind = latestWStr;
                    if (latestDStr !== '-') latestBuoyData[targetKey].windDir = latestDStr;
                    hasAnyData = true;
                }
                if (latestBuoyData[targetKey].sigWave !== null) {
                    const sigW = parseFloat(kData.sig_wave);
                    if (!isNaN(sigW) && sigW >= 0 && sigW <= 20) {
                        latestSigStr = sigW.toFixed(1);
                        latestBuoyData[targetKey].sigWave = latestSigStr;
                        hasAnyData = true;
                    }
                    const maxW = parseFloat(kData.max_wave);
                    if (!isNaN(maxW) && maxW >= 0 && maxW <= 30) {
                        latestMaxStr = maxW.toFixed(1);
                        latestBuoyData[targetKey].maxWave = latestMaxStr;
                        hasAnyData = true;
                    }
                }
                if (hasAnyData) {
                    upsertStationHistory(targetKey, { sortKey: fallbackSortKey, time: fallbackTime, wind: latestWStr, windDir: latestDStr, sigWave: latestSigStr, maxWave: latestMaxStr });
                    updatedCount++;
                    saveStationHistoryCache();
                    updateStatusText();
                    renderOperationBoard();
                }
            }).catch(() => {})
    );

    await Promise.allSettled([pAws, pBuoy, pWarn, pNmpnt, ...pKhoaList]);

    if (updatedCount > 0) {
        updateStatusText();
        if (!isAuto) alert(`✅ 해양기상 관측 데이터가 정상 반영되었습니다!`);
    } else {
        if (recvEl) recvEl.innerText = `⚠️ 수신된 기상 데이터 없음`;
    }

    const needSeaObsBackfill = (!isAuto) || ['해수서파고', '진도파고', '조도파고', '맹골수도파고', '제주항파고', '낙월도파고', '영광파고'].some(
        k => !Array.isArray(stationHistoryMap[k]) || stationHistoryMap[k].filter(h => isWithinLast6Hours(h.sortKey)).length < 3
    );
    if (needSeaObsBackfill) {
        fetchKmaApi("sea_obs_hist", authKey, 20000).then(textSeaHist => {
            if (textSeaHist) {
                parseSeaObsTextData(textSeaHist, latestTsByKey);
                saveStationHistoryCache();
                renderOperationBoard();
            }
        }).catch(() => {});
    }
};

// ==========================================
// 6. 타이머 제어 및 기상/API 설정 모달
// ==========================================
function startCountdownTimer() {
    stopCountdownTimer();
    let sel = document.getElementById('auto-refresh-select');
    let intervalSec = sel ? parseInt(sel.value, 10) : 300;
    nextRefreshRemainingSec = intervalSec;

    const clockEl = document.getElementById('current-clock');
    if (clockEl) clockEl.innerText = `🕒 현재시각: ${new Date().toTimeString().split(' ')[0]}`;

    countdownIntervalId = setInterval(() => {
        const curTimeStr = new Date().toTimeString().split(' ')[0];
        const clockEl = document.getElementById('current-clock');
        if (clockEl) clockEl.innerText = `🕒 현재시각: ${curTimeStr}`;

        const counterEl = document.getElementById('next-refresh-counter');
        const selectEl = document.getElementById('auto-refresh-select');
        const curSelVal = selectEl ? parseInt(selectEl.value, 10) : 300;

        if (curSelVal === 0) {
            if (counterEl) counterEl.innerText = `⏳ 다음 갱신: 정지됨`;
            return;
        }

        if (nextRefreshRemainingSec > 0) {
            nextRefreshRemainingSec--;
            const m = String(Math.floor(nextRefreshRemainingSec / 60)).padStart(2, '0');
            const s = String(nextRefreshRemainingSec % 60).padStart(2, '0');
            if (counterEl) counterEl.innerText = `⏳ 다음 갱신: ${m}:${s}`;
        } else {
            nextRefreshRemainingSec = curSelVal;
            const boardSec = document.getElementById('board-section');
            if (boardSec && boardSec.style.display === 'block') {
                fetchWeatherRealtime(true);
            }
        }
    }, 1000);
}

function stopCountdownTimer() {
    if (countdownIntervalId) {
        clearInterval(countdownIntervalId);
        countdownIntervalId = null;
    }
}

window.changeAutoRefreshInterval = function(valStr) {
    let sec = parseInt(valStr, 10);
    nextRefreshRemainingSec = sec;
    const counterEl = document.getElementById('next-refresh-counter');
    if (sec === 0) {
        if (counterEl) counterEl.innerText = `⏳ 다음 갱신: 정지됨`;
    } else {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        if (counterEl) counterEl.innerText = `⏳ 다음 갱신: ${m}:${s}`;
    }
};

window.manualRefreshWeather = function() {
    let sel = document.getElementById('auto-refresh-select');
    let sec = sel ? parseInt(sel.value, 10) : 300;
    nextRefreshRemainingSec = sec;
    fetchWeatherRealtime(false);
};

function loadSavedApiKey() {
    let key = localStorage.getItem("kma_apihub_authkey");
    if (!key || key !== DEFAULT_KMA_AUTHKEY) {
        localStorage.setItem("kma_apihub_authkey", DEFAULT_KMA_AUTHKEY);
    }
}

window.openApiSettingModal = () => {
    let currentKey = localStorage.getItem("kma_apihub_authkey") || DEFAULT_KMA_AUTHKEY;
    document.getElementById('kma-api-key-input').value = currentKey;
    let nmpntKey = localStorage.getItem("nmpnt_service_key") || DEFAULT_NMPNT_KEY;
    document.getElementById('nmpnt-key-input').value = nmpntKey;
    let khoaKey = localStorage.getItem("khoa_api_key") || DEFAULT_KHOA_KEY;
    let khoaInput = document.getElementById('khoa-key-input');
    if (khoaInput) khoaInput.value = khoaKey;

    document.getElementById('chk-sea-1').checked = !!activeSeaWarnings['서해남부북쪽안쪽먼바다'];
    document.getElementById('chk-sea-2').checked = !!activeSeaWarnings['서해남부남쪽안쪽먼바다'];
    document.getElementById('chk-sea-3').checked = !!activeSeaWarnings['서해남부앞바다(전남중부)'];
    document.getElementById('chk-sea-4').checked = !!activeSeaWarnings['서해남부앞바다(전남남부)'];
    document.getElementById('chk-sea-5').checked = !!activeSeaWarnings['서해남부앞바다(전남북부)'];
    document.getElementById('chk-sea-6').checked = !!activeSeaWarnings['남해서부서쪽먼바다'];
    document.getElementById('chk-sea-7').checked = !!activeSeaWarnings['제주도북부앞바다'];

    document.getElementById('api-modal').style.display = 'flex';
};

window.closeApiSettingModal = () => { document.getElementById('api-modal').style.display = 'none'; };

window.openRawWarnModal = () => {
    const modal = document.getElementById('raw-warn-modal');
    if (!modal) return;

    const summaryHtml = buildWeatherNuriSummaryHtml(latestRawWarnText);
    const detailTableHtml = buildWeatherDetailTableHtml(latestRawWarnText);
    const mapImgUrl = `/api/kma?type=warn_img&tmFc=${encodeURIComponent(latestWarnTmFc)}&tmEf=${encodeURIComponent(latestWarnTmEf)}&_t=${Date.now()}`;

    modal.innerHTML = `
        <div style="background:#fff; width:920px; max-width:96vw; max-height:90vh; border-radius:12px; box-shadow:0 12px 30px rgba(0,0,0,0.3); display:flex; flex-direction:column; overflow:hidden;">
            <div style="padding:14px 20px; background:#1E293B; color:#fff; display:flex; justify-content:space-between; align-items:center;">
                <h3 style="margin:0; font-size:16px;">📢 기상특보 종합 현황 (기상청 날씨누리 연동)</h3>
                <button onclick="closeRawWarnModal()" style="background:none; border:none; color:#fff; font-size:20px; cursor:pointer; font-weight:bold;">✕</button>
            </div>
            <div style="padding:18px; overflow-y:auto; flex:1; background:#F8FAFC;">
                <div style="display:flex; flex-wrap:wrap; gap:18px; align-items:flex-start;">
                    <div style="flex:1 1 320px; background:#fff; border:1px solid #CBD5E1; border-radius:8px; padding:10px; text-align:center;">
                        <div style="font-size:13px; font-weight:bold; color:#0F172A; margin-bottom:8px;">🗺️ 특보 발효현황 해역도</div>
                        <img src="${mapImgUrl}"
                             onerror="renderFallbackWarningSvgMap(this)"
                             alt="기상특보 발효현황 지도"
                             style="width:100%; max-width:380px; height:auto; border-radius:6px; border:1px solid #E2E8F0;">
                    </div>
                    <div style="flex:1.4 1 400px; background:#fff; border:1px solid #CBD5E1; border-radius:8px; padding:14px;">
                        <div style="font-size:14px; font-weight:bold; color:#0F172A; margin-bottom:8px;">▪ 특보 발효현황 및 특보 내용</div>
                        ${summaryHtml}
                    </div>
                </div>

                ${detailTableHtml}

                <details style="margin-top:14px; background:#fff; border:1px solid #CBD5E1; border-radius:8px; padding:10px 14px;">
                    <summary style="cursor:pointer; font-size:12.5px; font-weight:bold; color:#475569;">📄 기상청 API 원본 전문 보기 (클릭 시 펼침)</summary>
                    <textarea readonly style="width:100%; height:160px; margin-top:8px; font-family:monospace; font-size:11.5px; border:1px solid #E2E8F0; border-radius:6px; padding:8px; background:#F1F5F9; color:#334155;">${latestRawWarnText || ''}</textarea>
                </details>
            </div>
            <div style="padding:12px 20px; background:#E2E8F0; text-align:right;">
                <button onclick="closeRawWarnModal()" style="padding:7px 18px; background:#334155; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:13px; font-weight:bold;">닫기</button>
            </div>
        </div>
    `;
    modal.style.display = 'flex';
};

window.closeRawWarnModal = () => { document.getElementById('raw-warn-modal').style.display = 'none'; };

window.toggleManualWarning = (seaName, isChecked) => {
    activeSeaWarnings[seaName] = isChecked ? '풍랑주의보(발효중)' : null;
    renderOperationBoard();
};

window.saveApiKeyModal = () => {
    let key = document.getElementById('kma-api-key-input').value.trim() || DEFAULT_KMA_AUTHKEY;
    let nmpntKey = document.getElementById('nmpnt-key-input').value.trim() || DEFAULT_NMPNT_KEY;
    let khoaInput = document.getElementById('khoa-key-input');
    let khoaKey = khoaInput ? (khoaInput.value.trim() || DEFAULT_KHOA_KEY) : DEFAULT_KHOA_KEY;

    localStorage.setItem("kma_apihub_authkey", key);
    localStorage.setItem("nmpnt_service_key", nmpntKey);
    localStorage.setItem("khoa_api_key", khoaKey);
    alert(`설정 완료! 기상청/측위원/조사원 키가 저장되었습니다.`);
    closeApiSettingModal();
    fetchWeatherRealtime();
};
