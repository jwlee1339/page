// app.js
// 處理 UI 互動與事件
/* global SlopeArea, Chart */
document.addEventListener('DOMContentLoaded', () => {
    const exampleBtn = document.getElementById('exampleBtn');
    const fileInput = document.getElementById('fileInput');
    const calculateBtn = document.getElementById('calculateBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const fileContentEl = document.getElementById('fileContent');
    const resultsSummaryEl = document.getElementById('resultsSummary');
    const resultsTableContainerEl = document.getElementById('resultsTableContainer');
    const paramsSection = document.getElementById('paramsSection');
    const paramsContainer = document.getElementById('paramsContainer');
    const chartCanvas = document.getElementById('sectionChart');
    const measurementInfo = document.getElementById('measurementInfo');

    let sectionData = null;
    let fullReportText = '';
    let chartInstance = null;

    const exampleData = `* Ke81.txt : slope area method to compute peak flow
* 
* 2024-02-25
3   wra
;
KE80.1      39     34727    12.5   0.035
;     [X     Y]       [X     Y]       [X     Y]       [X     Y]       [X     Y]
   -11.5   17.50   -11.5   17.64   -11.5   17.50   -11.1   17.50   -11.0   16.28
    -5.5   16.36      .5   16.29      .5   18.73      .9   18.73      .9   16.77
     4.2   16.77     4.3   16.52    16.3   10.68    20.1   10.62    20.2    9.65
    21.1    9.67    21.2    8.71    22.3    8.71    22.4    7.77    23.4    7.76
    23.5    6.66    24.6    6.53    24.7    5.66    25.6    5.62    25.7    4.66
    26.5    4.64    29.7    3.49    52.3    4.26    61.0    4.85    65.3    7.77
    70.9   10.76    73.9   10.89    81.7   16.03    82.2   16.04    82.2   16.26
    82.2   16.04    86.7   16.09    86.7   19.21    87.1   19.21
;
 KE81       62     34958    13.1   0.035
;     [X     Y]       [X     Y]       [X     Y]       [X     Y]       [X     Y]
  -12.66   17.99  -12.40   17.83  -12.30   17.80  -12.20   17.80  -12.19   17.63
  -12.00   17.34  -11.98   17.10  -11.62   17.10  -11.61   16.35  -11.02   16.35
  -10.97   17.10   -5.62   17.20    0.27   17.14    0.28   16.35    0.88   16.35
    0.90   17.15    1.15   17.15    1.20   17.45    1.38   17.37    1.42   19.46
    1.80   19.41    1.89   16.99    3.65   16.99    6.39   16.80   18.13   11.00
   22.10   10.67   22.20    9.67   23.13    9.56   23.22    8.99   23.96    8.76
   24.14    8.21   24.83    7.88   25.13    6.88   25.84    6.74   26.03    5.98
   26.90    5.73   27.02    5.09   28.01    4.75   28.29    4.28   34.26    3.80
   38.04    3.97   42.51    4.01   46.54    3.41   52.46    3.09   56.16    3.43
   58.16    4.15   60.06    5.56   64.83    5.64   73.59    6.93   81.69   11.63
   85.22   12.20   91.75   16.26   93.47   16.49   93.62   16.52   96.56   16.51
   96.58   16.59   98.39   16.52   98.41   19.36   98.68   19.36   98.70   17.13
   98.94   17.13   99.23   17.08
;
 KE83        42    35203   13.35   0.035
;     [X     Y]       [X     Y]       [X     Y]       [X     Y]       [X     Y]
  -10.18   15.51   -9.75   19.93   -8.88   19.96   -8.14   20.07   -8.11   19.95
   -4.56   19.97   -4.03   19.95   -3.90   20.05    3.92   19.35    8.25   18.34
   20.00   14.04   31.44    9.96   40.45    8.72   43.77    7.11   46.52    4.97
   49.65    4.35   54.24    4.16   58.79    4.32   66.44    4.52   72.20    4.34
   77.20    4.14   80.12    3.90   85.42    4.18   87.35    4.57   89.33    5.12
   95.23    5.27   96.07    6.21   98.91    6.42  108.07   11.83  111.16   12.07
  118.56   16.93  122.62   16.93  122.63   19.86  123.05   19.91  123.11   17.86
  126.04   17.74  126.13   17.72  126.96   17.69  136.96   17.72  161.00   17.52
  161.94   17.52  165.47   17.50
`;

    fileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target.result;
            processInputText(text);
        };
        reader.readAsText(file, 'UTF-8');
    });

    exampleBtn.addEventListener('click', () => {
        // 清除可能已選擇的檔案，避免混淆
        fileInput.value = '';
        processInputText(exampleData);
    });

    function processInputText(text) {
        fileContentEl.textContent = text;
        try {
            sectionData = SlopeArea.parseInput(text);
            displayEditableParameters(sectionData);
            paramsSection.style.display = 'block';
            calculateBtn.disabled = false;
            clearResults();
        } catch (error) {
            paramsSection.style.display = 'none';
            alert(`資料處理失敗: ${error.message}`);
            calculateBtn.disabled = true;
        }
    }

    calculateBtn.addEventListener('click', () => {
        // 從 UI 更新 sectionData
        updateSectionDataFromUI();
        // 執行計算並更新所有 UI
        performCalculation();
    });

    downloadBtn.addEventListener('click', () => {
        if (!fullReportText) return;
        const blob = new Blob([fullReportText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'SlopeArea_Result.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    function clearResults() {
        resultsSummaryEl.innerHTML = '';
        resultsTableContainerEl.innerHTML = '';
        // 當重新上傳檔案時，保留參數表格，但清除結果
        downloadBtn.style.display = 'none';
        fullReportText = '';
        measurementInfo.textContent = '點擊斷面線以顯示座標';
        if (chartInstance) {
            chartInstance.destroy();
            chartInstance = null;
        }
    }

    function performCalculation(updateChart = true) {
        if (!sectionData || sectionData.length < 2) {
            alert("需要至少 2 個斷面資料才能計算。");
            return;
        }

        // 增加水位檢查功能
        // 陣列中，索引越大代表越上游 (e.g., data[0]是下游, data[1]是中游, data[2]是上游)
        // 因此，上游斷面的水位必須高於下游斷面
        for (let i = 0; i < sectionData.length - 1; i++) {
            const downstreamSection = sectionData[i];
            const upstreamSection = sectionData[i+1];
            if (upstreamSection.Stage <= downstreamSection.Stage) {
                alert(`水位設定錯誤：\n斷面 ${upstreamSection.StId} (上游) 的水位 (${upstreamSection.Stage.toFixed(2)}m) 必須高於斷面 ${downstreamSection.StId} (下游) 的水位 (${downstreamSection.Stage.toFixed(2)}m)。`);
                return; // 中止計算
            }
        }

        // 清空舊的結果顯示
        resultsSummaryEl.innerHTML = '';
        resultsTableContainerEl.innerHTML = '';

        let report = '';
        const now = new Date();
        const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

        report += `* 坡度面積法估計洪峰流量 *\n`;
        const inputFileName = fileInput.files[0] ? fileInput.files[0].name : '範例資料 (Ke81.txt)';
        report += `Input file : ${inputFileName}\n`;
        report += `Output file : SlopeArea_Result.txt\n`; // Corrected from C# version
        report += `Created at ${timestamp}\n\n`;

        // 1. 斷面基本資料摘要表
        report += "    StId,   Station,      nc,   Stage,FlowArea,  Perim.,TopWidth\n";
        sectionData.forEach(sd => {
            const { A, P, B } = SlopeArea.AandP(sd.SecPoints, sd.Stage);
            report += `${sd.StId.padStart(8)},${String(sd.Station).padStart(10)},${sd.nc.toFixed(3).padStart(8)},`;
            report += `${sd.Stage.toFixed(2).padStart(8)},${A.toFixed(2).padStart(8)},${P.toFixed(2).padStart(8)},${B.toFixed(2).padStart(8)}\n`;
        });

        // 2. 流量計算
        report += "\n* Find peak flow by flow area method *\n";
        let finalQ = 0;

        const Q2 = SlopeArea.peakFlow2(sectionData[0], sectionData[1]);
        if (!isNaN(Q2)) {
            report += `By Formula, 2 sections : Q2=${Q2.toFixed(2).padStart(10)} (cms)\n`;
            resultsSummaryEl.innerHTML += `<div>2 斷面公式解流量 Q2 = <strong>${Q2.toFixed(2)}</strong> cms</div>`;
            finalQ = Q2;
        } else {
             report += `By Formula, 2 sections : 計算失敗\n`;
             resultsSummaryEl.innerHTML += `<div>2 斷面公式解流量 Q2 = <strong>計算失敗</strong></div>`;
        }

        if (sectionData.length > 2) {
            const Q3 = SlopeArea.peakFlow3(sectionData[0], sectionData[1], sectionData[2]);
             if (!isNaN(Q3)) {
                report += `By Formula, 3 sections : Q3=${Q3.toFixed(2).padStart(10)} (cms)\n`;
                resultsSummaryEl.innerHTML += `<div>3 斷面公式解流量 Q3 = <strong>${Q3.toFixed(2)}</strong> cms</div>`;
                finalQ = Q3;
            } else {
                report += `By Formula, 3 sections : 計算失敗\n`;
                resultsSummaryEl.innerHTML += `<div>3 斷面公式解流量 Q3 = <strong>計算失敗</strong></div>`;
            }
        }
        
        // 3. 斷面水力條件
        const allParams = [];
        sectionData.forEach(sd => {
            const params = SlopeArea.getHydraulicParams(sd, finalQ);
            allParams.push(params);
            report += "\n";
            report += `斷面水力條件:\n`;
            for (const [key, value] of Object.entries(params)) {
                const formattedValue = typeof value === 'number' ? value.toFixed(key.includes('K') ? 4 : 2).padStart(10) : value;
                report += `${key.padEnd(12)}: ${formattedValue}\n`;
            }
        });
        
        displayTable(allParams);
        fullReportText = report;
        downloadBtn.style.display = 'inline-block';

        if (updateChart) drawChart(sectionData);
    }

    function displayEditableParameters(data) {
        paramsContainer.innerHTML = ''; // 清空舊的參數表格
        if (!data || data.length === 0) return;

        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const tbody = document.createElement('tbody');
    
        // 標頭
        const headerRow = document.createElement('tr');
        const headers = ["斷面 ID", "洪痕水位 (Stage)", "曼寧糙度 (n)"];
        headers.forEach(text => {
            const th = document.createElement('th');
            th.textContent = text;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
    
        // 內容
        data.forEach((section, index) => {
            const row = document.createElement('tr');
    
            // 斷面 ID
            const idCell = document.createElement('td');
            idCell.textContent = section.StId;
            row.appendChild(idCell);

            // 水位輸入框
            const stageCell = document.createElement('td');
            const stageInput = createNumericInput(section.Stage, '0.01', index, 'Stage');
            stageCell.appendChild(stageInput);
            row.appendChild(stageCell);
    
            // 曼寧 n 輸入框
            const ncCell = document.createElement('td');
            const ncInput = createNumericInput(section.nc, '0.001', index, 'nc');
            ncCell.appendChild(ncInput);
            row.appendChild(ncCell);

            tbody.appendChild(row);
        });

        table.appendChild(thead);
        table.appendChild(tbody);
        paramsContainer.appendChild(table);
    }

    // 輔助函式：建立數字輸入框
    function createNumericInput(value, step, index, param) {
        const input = document.createElement('input');
        input.type = 'number';
        input.value = value.toFixed(3);
        input.step = step;
        input.dataset.index = index;
        input.dataset.param = param;
        return input;
    }

    function displayTable(data) {
        if (!data || data.length === 0) return;

        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const tbody = document.createElement('tbody');
        
        // 標頭
        const headerRow = document.createElement('tr');
        const headers = ["參數", ...data.map(d => d.名稱)];
        headers.forEach(text => {
            const th = document.createElement('th');
            th.textContent = text;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);

        // 內容
        const keys = Object.keys(data[0]).filter(k => k !== '名稱');
        keys.forEach(key => {
            const row = document.createElement('tr');
            const th = document.createElement('th');
            th.textContent = key;
            row.appendChild(th);

            data.forEach(section => {
                const td = document.createElement('td');
                const value = section[key];
                td.textContent = typeof value === 'number' ? value.toFixed(2) : value;
                row.appendChild(td);
            });
            tbody.appendChild(row);
        });

        table.appendChild(thead);
        table.appendChild(tbody);
        resultsTableContainerEl.appendChild(table);
    }

    function updateParameterInputs() {
        sectionData.forEach((sd, index) => {
            const stageInput = document.querySelector(`input[data-index='${index}'][data-param='Stage']`);
            const ncInput = document.querySelector(`input[data-index='${index}'][data-param='nc']`);
            if (stageInput) stageInput.value = sd.Stage.toFixed(3);
            if (ncInput) ncInput.value = sd.nc.toFixed(3);
        });
    }


    function updateSectionDataFromUI() {
        const inputs = paramsContainer.querySelectorAll('input[type="number"]');
        inputs.forEach(input => {
            const index = input.dataset.index;
            const param = input.dataset.param;
            const value = parseFloat(input.value);
            if (sectionData[index] && !isNaN(value)) {
                sectionData[index][param] = value;
            }
        });
    }

    function drawChart(data) {
        if (chartInstance) chartInstance.destroy();

        const colors = ['#007bff', '#dc3545', '#28a745'];

        const datasets = data.flatMap((sd, index) => {
            const colors = ['#007bff', '#dc3545', '#28a745'];
            const color = colors[index % colors.length];

            // 斷面線
            const sectionLine = {
                label: `${sd.StId} - 斷面`,
                isDraggable: false, // 自訂屬性，標記此 dataset 不可拖曳
                data: sd.SecPoints.map(p => ({ x: p[0], y: p[1] })),
                borderColor: color,
                borderWidth: 2,
                showLine: true,
                fill: false,
                pointRadius: 0,
                type: 'line'
            };

            // 水位線
            const waterLine = {
                label: `${sd.StId} - 水位 (${sd.Stage.toFixed(2)}m)`,
                isDraggable: true, // 自訂屬性，標記此 dataset 可拖曳
                data: [
                    { x: sd.SecPoints[0][0], y: sd.Stage },
                    { x: sd.SecPoints[sd.SecPoints.length - 1][0], y: sd.Stage }
                ],
                borderColor: color,
                borderDash: [5, 5],
                borderWidth: 1.5,
                showLine: true,
                fill: false,
                // 設定一個非零的半徑讓拖曳功能生效，但平時看不見
                pointRadius: 1,
                pointHoverRadius: 8, // 滑鼠懸停時顯示較大的點，方便拖曳
                type: 'line'
            };

            return [sectionLine, waterLine];
        });

        const ctx = chartCanvas.getContext('2d');
        chartInstance = new Chart(ctx, { // eslint-disable-line no-undef
            type: 'line',
            data: {
                datasets: [
                    ...datasets,
                    // 新增一個全域的測量點 dataset
                    {
                        type: 'scatter',
                        label: '測量點',
                        data: [],
                        pointBackgroundColor: 'gold',
                        pointRadius: 6,
                        pointBorderColor: 'black',
                        pointBorderWidth: 2,
                        showLine: false,
                        order: -1, // 確保點在最上層
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'linear',
                        position: 'bottom',
                        title: {
                            display: true,
                            text: '橫向距離 (m)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: '高程 (m)'
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: '河道斷面與洪痕水位圖'
                    },
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        // 加上這個空的 tooltip 設定以修正 dragdata 外掛的錯誤
                    },
                    // 點擊事件處理
                    onClick: (e) => {
                        const canvasPosition = Chart.helpers.getRelativePosition(e, chartInstance); // eslint-disable-line no-undef
                        const clickedX = chartInstance.scales.x.getValueForPixel(canvasPosition.x);

                        // 尋找最近的斷面線
                        const nearestElements = chartInstance.getElementsAtEventForMode(e, 'nearest', { intersect: false }, true);
                        const sectionElement = nearestElements.find(el => {
                            const dataset = chartInstance.data.datasets[el.datasetIndex];
                            return dataset.isDraggable === false; // 我們的斷面線被標記為不可拖曳
                        });

                        if (!sectionElement) return;

                        const datasetIndex = sectionElement.datasetIndex;
                        const sectionPoints = chartInstance.data.datasets[datasetIndex].data;

                        // 找到X軸上左右兩側的點
                        let p1 = null, p2 = null;
                        for (let i = 0; i < sectionPoints.length - 1; i++) {
                            if (sectionPoints[i].x <= clickedX && sectionPoints[i+1].x >= clickedX) {
                                p1 = sectionPoints[i];
                                p2 = sectionPoints[i+1];
                                break;
                            }
                        }

                        if (p1 && p2) {
                            // 線性插值計算Y值
                            const slope = (p2.y - p1.y) / (p2.x - p1.x);
                            const interpolatedY = p1.y + slope * (clickedX - p1.x);

                            // 更新測量點資料集
                            const measurementDataset = chartInstance.data.datasets.find(ds => ds.label === '測量點');
                            if (measurementDataset) {
                                measurementDataset.data = [{ x: clickedX, y: interpolatedY }];
                                chartInstance.update('none'); // 'none'避免重繪動畫

                                // 更新資訊顯示
                                measurementInfo.innerHTML = `<strong>測量點座標:</strong><br>
                                    X: ${clickedX.toFixed(2)} m<br>
                                    Y: ${interpolatedY.toFixed(2)} m`;
                            }
                        }
                    },
                    dragData: {
                        round: 2, // 拖曳時數值的小數位數
                        dragX: false, // 禁止水平拖曳
                        // 判斷哪些 dataset 可以拖曳
                        dragData: (e, datasetIndex) => {
                            const isDraggable = chartInstance.data.datasets[datasetIndex].isDraggable;
                            return isDraggable === true;
                        },
                        // 拖曳過程中的即時回呼
                        onDrag: function(e, datasetIndex, index, value) {
                            e.target.style.cursor = 'grabbing';
                            // 更新對應斷面的水位
                            sectionData[Math.floor(datasetIndex / 2)].Stage = value.y;
                            // 即時更新參數輸入框
                            updateParameterInputs();
                            // 只計算和更新摘要，避免效能問題
                            performCalculation(false); 
                        },
                        // 拖曳結束後的回呼
                        onDragEnd: function(e, datasetIndex, index, value) {
                            e.target.style.cursor = 'default';
                            // 執行完整的計算和 UI 更新
                            performCalculation(true);
                        },
                    }
                }
            }
        });
    }
});
