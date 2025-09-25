function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const scriptTimeZone = Session.getScriptTimeZone();

    // Parse POST data
    const data = JSON.parse(e.postData.contents);
    const count = Number(data.count) || 0;
    const rawWeight = Number(data.weight) || 0;
    const weight = (rawWeight / 22.5) * 23;

    let actualTime = data.timestamp ? new Date(data.timestamp) : new Date();

    if (count === 0) return ContentService.createTextOutput("Ignored zero count");

    // Midnight rule: If between 00:00 and 05:59 → set date to previous day
    let adjustedTime = new Date(actualTime);
    if (adjustedTime.getHours() < 6) {
      adjustedTime.setDate(adjustedTime.getDate() - 1);
    }

    // Format adjusted date for sheet
    const adjustedDateOnlyStr = Utilities.formatDate(adjustedTime, scriptTimeZone, "yyyy-MM-dd");
    const adjustedDateOnly = new Date(adjustedDateOnlyStr);

    const sheetName = Utilities.formatDate(adjustedDateOnly, scriptTimeZone, "MM/yyyy");
    let sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);

      // Insert header row
      sheet.appendRow([
        "Actual Received Time",
        "Adjusted Entry Date",
        "Count",
        "Weight (kg)",
        "Cumulative Count",
        "Cumulative Weight"
      ]);

      // Style header
      sheet.setRowHeight(1, 30);
      sheet.getRange(1, 1, 1, 6)
        .setFontWeight("bold")
        .setHorizontalAlignment("center");
    }

    const lastRow = sheet.getLastRow();

    // Duplicate check
    if (lastRow >= 2) {
      const lastActualTime = new Date(sheet.getRange(lastRow, 1).getValue()).getTime();
      const lastCount = Number(sheet.getRange(lastRow, 3).getValue()) || 0;
      const timeDiff = (actualTime.getTime() - lastActualTime) / 1000; // seconds

      if (count === lastCount && timeDiff >= 0 && timeDiff < 6000) {
        return ContentService.createTextOutput("Ignored duplicate count within 6000 seconds.");
      }
    }

    // Append data
    sheet.appendRow([
      actualTime,
      adjustedDateOnlyStr,
      count,
      weight
    ]);

    // Cumulative calculation
    const newLastRow = sheet.getLastRow();
    const countValues = sheet.getRange(2, 3, newLastRow - 1).getValues();
    const weightValues = sheet.getRange(2, 4, newLastRow - 1).getValues();

    const totalCount = countValues.reduce((sum, row) => sum + (Number(row[0]) || 0), 0);
    const totalWeight = weightValues.reduce((sum, row) => sum + (Number(row[0]) || 0), 0);

    sheet.getRange(newLastRow, 5).setValue(totalCount);
    sheet.getRange(newLastRow, 6).setValue(totalWeight);
    sheet.getRange(newLastRow, 1, 1, 6).setBorder(true, true, true, true, true, true);

    // Center-align all data
    sheet.getRange(2, 1, newLastRow - 1, 6).setHorizontalAlignment("center");

    // Email notification
    const recipients = "bimsarads@gmail.com, mike@devagiri-teas.com, gm@devagiri-estate.com";
    const subject = "Tea Bag Count Received";

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; background-color: #e6f4ea; color: #2f4f2f; padding: 20px; border-radius: 10px; max-width: 500px;">
        <h2 style="color: #3b7a57; border-bottom: 2px solid #7bc67e; padding-bottom: 8px;">
          Tea Bag Count Received
        </h2>
        <p><strong>Total number of tea bags:</strong> ${count}</p>
        <p><strong>Approximate total weight of tea received:</strong> ${weight} kg</p>
        <hr>
        <p><strong>Upto todate bag count:</strong> ${totalCount}</p>
        <p><strong>Upto todate bag weight:</strong> ${totalWeight} kg</p>
        <p>
          <a href="https://docs.google.com/spreadsheets/d/1gueOUcFiGil0U7FyC3kE8jJBw8dtDo-O9-nfxRtQ9d8/edit?usp=sharing">Google Sheets Link</a>
        </p>
        <small>*** This is an automatically generated email. Do not reply ***</small>
      </div>
    `;

    MailApp.sendEmail({
      to: recipients,
      subject: subject,
      htmlBody: htmlBody
    });

    Logger.log("Logged and emailed successfully");
    return ContentService.createTextOutput("Logged and emailed successfully");

  } catch (err) {
    return ContentService.createTextOutput("Error: " + err.toString());
  }
}
