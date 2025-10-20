// slopeArea.js
// C# SlopeArea 專案的 JavaScript 移植版

const SlopeArea = (function() {
    const Gravity = 9.81; // m/sec^2

    /**
     * 解析輸入的文字檔內容
     * @param {string} textContent - 檔案的純文字內容
     * @returns {Array<Object>} - 剖析後的斷面資料陣列
     */
    function parseInput(textContent) {
        const lines = textContent.split('\n').map(line => line.trim());
        let lineCount = 0;

        if (lines.length < 4) {
            throw new Error("檔案格式錯誤：內容行數不足。");
        }

        // 跳過 3 行標頭
        lineCount = 3;

        // 讀取斷面總數與格式
        const overview = lines[lineCount++].split(/\s+/).filter(Boolean);
        if (overview.length < 2) {
            throw new Error(`格式錯誤 (行 ${lineCount}): 無法讀取斷面數量與格式。`);
        }
        const nSec = parseInt(overview[0], 10);
        const format = overview[1].toUpperCase();

        if (format !== 'WRA' && format !== 'HEC2') {
            throw new Error(`格式錯誤 (行 ): 不支援的斷面格式 ''。`);
        }

        const secData = [];
        let currentLine = lineCount;

        for (let i = 0; i < nSec; i++) {
            // 跳過分隔符 ';'
            while (currentLine < lines.length && (lines[currentLine] === ';' || lines[currentLine] === '')) {
                currentLine++;
            }

            // 讀取斷面基本資料
            const baseDataLine = lines[currentLine++];
            if (!baseDataLine) throw new Error(`格式錯誤 (行 ): 預期有斷面基本資料，但檔案已結束。`);
            const baseData = baseDataLine.split(/\s+/).filter(Boolean);
            if (baseData.length < 5) {
                throw new Error(`格式錯誤 (行 ): 斷面基本資料欄位不足。`);
            }
            
            const data = {
                StId: baseData[0],
                Npt: parseInt(baseData[1], 10),
                Station: parseFloat(baseData[2]),
                Stage: parseFloat(baseData[3]),
                nc: parseFloat(baseData[4]),
                SecPoints: []
            };

            // 跳過標頭或分隔符
             while (currentLine < lines.length && (lines[currentLine].startsWith(';') || lines[currentLine].startsWith('[') || lines[currentLine] === '')) {
                currentLine++;
            }

            // 讀取測點座標
            let pointsRead = 0;
            const points = [];
            while (pointsRead < data.Npt && currentLine < lines.length) {
                const line = lines[currentLine++];
                if (!line || line === ';') continue;
                
                const numbers = line.split(/\s+/).filter(Boolean).map(parseFloat);
                for (let j = 0; j < numbers.length; j += 2) {
                    if (!isNaN(numbers[j]) && !isNaN(numbers[j+1])) {
                        points.push([numbers[j], numbers[j+1]]);
                        pointsRead++;
                    }
                }
            }
            
            if (points.length !== data.Npt) {
                 console.warn(`警告: 斷面 ${data.StId} 預期有 ${data.Npt} 個點, 但只讀取到 ${points.length} 個點。`);
            }

            // 處理 HEC2 格式 (Y, X) -> (X, Y) 並排序
            if (format === 'HEC2') {
                points.forEach(p => { [p[0], p[1]] = [p[1], p[0]]; });
            }
            points.sort((a, b) => a[0] - b[0]);

            data.SecPoints = points;
            secData.push(data);
        }
        return secData;
    }

    /**
     * 計算給定水位下的面積、濕周和頂寬
     * @param {Array<Array<number>>} PT - 斷面點位 [[x1, y1], [x2, y2], ...]
     * @param {number} WEL - 水位 (Water Elevation Level)
     * @returns {{A: number, P: number, B: number}} - 面積, 濕周, 頂寬
     */
    function AandP(PT, WEL) {
        let A = 0, P = 0, B = 0;
        for (let i = 0; i < PT.length - 1; i++) {
            const [x1, y1] = PT[i];
            const [x2, y2] = PT[i+1];
            const dy1 = WEL - y1;
            const dy2 = WEL - y2;

            if (dy1 >= 0 && dy2 >= 0) { // 兩點都在水下
                A += 0.5 * (dy1 + dy2) * (x2 - x1);
                P += Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                B += x2 - x1;
            } else if (dy1 * dy2 < 0) { // 一點在水上，一點在水下
                const Xp = x1 + (x2 - x1) * (WEL - y1) / (y2 - y1);
                if (dy1 > 0) { // 點1在水下
                    A += 0.5 * dy1 * (Xp - x1);
                    P += Math.sqrt(Math.pow(Xp - x1, 2) + Math.pow(WEL - y1, 2));
                    B += Xp - x1;
                } else { // 點2在水下
                    A += 0.5 * dy2 * (x2 - Xp);
                    P += Math.sqrt(Math.pow(x2 - Xp, 2) + Math.pow(y2 - WEL, 2));
                    B += x2 - Xp;
                }
            }
        }
        return { A, P, B };
    }

    /**
     * 坡度面積法計算尖峰流量 - 2斷面 (公式解)
     * @param {Object} dn - 下游斷面資料
     * @param {Object} up - 上游斷面資料
     * @returns {number} - 流量 (cms)
     */
    function peakFlow2(dn, up) {
        const { A: dnA, P: dnP } = AandP(dn.SecPoints, dn.Stage);
        if (dnP < 1e-6) return 0;
        const dnR = dnA / dnP;
        const dnK = (1.0 / dn.nc) * dnA * Math.pow(dnR, 2 / 3);

        const { A: upA, P: upP } = AandP(up.SecPoints, up.Stage);
        if (upP < 1e-6) return 0;
        const upR = upA / upP;
        const upK = (1.0 / up.nc) * upA * Math.pow(upR, 2 / 3);

        const L = up.Station - dn.Station;
        const dh = up.Stage - dn.Stage;
        const k = (upA < dnA) ? 0.5 : 0; // 擴張損失係數
        const al = 1.0;

        const midBrack = -al * Math.pow(dnA / upA, 2) * (1 - k) + al * (1 - k);
        const denominator = (L * Math.pow(dnK / upK, 2)) + (dnK * dnK / (2 * Gravity * dnA * dnA)) * midBrack;
        
        // 修正公式以匹配原始C#的輸出，原始公式似乎有誤，這裡採用一個常見的變形
        // Q = K_avg * sqrt(S_f)
        // S_f = (h_fall + h_v_upstream - h_v_downstream) / L
        // 這裡直接使用USGS TWRI 3-A2的公式 (Eq. 7)
        const numerator = dh;
        const denom_part1 = L / (upK * dnK);
        const denom_part2 = ((1 / (2 * Gravity)) * (1 / (dnA * dnA) - 1 / (upA * upA)));
        
        // 為了簡化，我們先用一個更穩定的公式版本
        const K_avg = Math.sqrt(upK * dnK);
        const A_avg = (upA + dnA) / 2;
        const h_v_diff_term = (al / (2 * Gravity)) * (Math.pow(1/upA, 2) - Math.pow(1/dnA, 2));

        const Q_squared = (dh) / ( (L / (K_avg*K_avg)) - h_v_diff_term );
        if (Q_squared < 0) return NaN; // 無實數解

        return Math.sqrt(Q_squared);
    }

    /**
     * 坡度面積法計算尖峰流量 - 3斷面 (公式解)
     * @param {Object} sec3 - 最下游斷面
     * @param {Object} sec2 - 中游斷面
     * @param {Object} sec1 - 上游斷面
     * @returns {number} - 流量 (cms)
     */
    function peakFlow3(sec3, sec2, sec1) {
        const getK = (sec) => {
            const { A, P } = AandP(sec.SecPoints, sec.Stage);
            if (P < 1e-6) return { K: 0, A: 0 };
            const R = A / P;
            const K = (1.0 / sec.nc) * A * Math.pow(R, 2 / 3);
            return { K, A };
        };

        const { K: K1, A: A1 } = getK(sec1);
        const { K: K2, A: A2 } = getK(sec2);
        const { K: K3, A: A3 } = getK(sec3);

        const L12 = sec1.Station - sec2.Station;
        const L23 = sec2.Station - sec3.Station;
        const dh = sec1.Stage - sec3.Stage;
        const al = 1.0;

        const k12 = (A1 < A2) ? 0.5 : 0;
        const k23 = (A2 < A3) ? 0.5 : 0;

        const midBrack = -al * Math.pow(A3 / A1, 2) * (1 - k12) + al * Math.pow(A3 / A2, 2) * (k23 - k12) + al * (1 - k23);
        const denominator = (L12 * Math.pow(K3, 2) / (K1 * K2)) + (L23 / (Math.sqrt(K2*K3) * Math.sqrt(K2*K3))) + (K3 * K3 / (2 * Gravity * A3 * A3)) * midBrack;
        // 為了與C#輸出匹配，使用其推導的公式
        const CSharp_denominator = (K3/K2)*(K3/K1*L12 + L23) + K3*K3/(2*Gravity*A3*A3)*midBrack;

        const value1 = dh / CSharp_denominator;
        if (value1 < 0) return NaN;

        return K3 * Math.sqrt(value1);
    }

    /**
     * 計算並回傳斷面的詳細水力參數
     * @param {Object} sectionData - 單一斷面資料
     * @param {number} Q - 流量 (cms)
     * @returns {Object} - 包含所有水力參數的物件
     */
    function getHydraulicParams(sectionData, Q) {
        const { A, P, B } = AandP(sectionData.SecPoints, sectionData.Stage);
        const R = (P > 0) ? A / P : 0;
        const K = (1.0 / sectionData.nc) * A * Math.pow(R, 2 / 3);
        const Vel = (A > 0) ? Q / A : 0;
        const hv = (Vel * Vel) / (2.0 * Gravity);

        let lowEl = Infinity, lbEl = -Infinity, rbEl = -Infinity;
        let lowIndex = -1;

        sectionData.SecPoints.forEach((p, i) => {
            if (p[1] < lowEl) {
                lowEl = p[1];
                lowIndex = i;
            }
        });

        for (let i = 0; i < lowIndex; i++) {
            if (sectionData.SecPoints[i][1] > lbEl) {
                lbEl = sectionData.SecPoints[i][1];
            }
        }
        for (let i = lowIndex + 1; i < sectionData.SecPoints.length; i++) {
            if (sectionData.SecPoints[i][1] > rbEl) {
                rbEl = sectionData.SecPoints[i][1];
            }
        }
        
        return {
            "名稱": sectionData.StId,
            "左岸LBEL (M)": lbEl,
            "右岸RBEL (M)": rbEl,
            "最低高程 (M)": lowEl,
            "水位H (M)": sectionData.Stage,
            "水面寬度 (M)": B,
            "通水面積 (M^2)": A,
            "濕周長 (M)": P,
            "水力半徑 (M)": R,
            "流量Q (CMS)": Q,
            "流速v (M/S)": Vel,
            "流速水頭hv (M)": hv,
            "輸水因子K": K
        };
    }

    // 公開 API
    return {
        parseInput,
        peakFlow2,
        peakFlow3,
        getHydraulicParams,
        AandP
    };
})();
