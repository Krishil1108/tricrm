const mongoose = require('mongoose');
const FinanceProject = require('../models/FinanceProject');
const ConfigurationVersionService = require('../services/ConfigurationVersionService');

// Fallback percentage configuration (used only if no active ConfigurationVersion has non-zero percentages)
const DEFAULT_PERCENTAGES = {
  profitMarginPercent: 40,
  drawingPercent: 30,
  documentsPercent: 2,
  siteVisitPercent: 10,
  marketingAndMiscPercent: 3,
  officeManagementPercent: 15
};

const PERCENTAGE_KEYS = [
  'profitMarginPercent',
  'drawingPercent',
  'documentsPercent',
  'siteVisitPercent',
  'marketingAndMiscPercent',
  'officeManagementPercent'
];

/**
 * Resolve the active default percentages from ConfigurationVersion (Configure modal),
 * falling back to DEFAULT_PERCENTAGES if the active configuration is all zeros.
 */
async function getActiveDefaultPercentages() {
  try {
    const currentVersion = await ConfigurationVersionService.getCurrentVersion();
    const cfg = currentVersion?.configuration || {};
    const resolved = {};
    let sum = 0;
    PERCENTAGE_KEYS.forEach((key) => {
      const val = Number(cfg[key]) || 0;
      resolved[key] = val;
      sum += val;
    });
    return sum > 0 ? resolved : { ...DEFAULT_PERCENTAGES };
  } catch (error) {
    console.warn('Could not load active ConfigurationVersion, using fallback defaults:', error.message);
    return { ...DEFAULT_PERCENTAGES };
  }
}

/**
 * Apply default expense distribution percentages to projects that don't have them configured
 * This script identifies projects where all percentage fields are 0 (not configured)
 * and applies the default percentages. Also creates payment entries if missing.
 */
async function applyDefaultPercentages() {
  try {
    console.log('🔍 Finding projects without expense distribution configured...');
    
    // Find projects where all percentage fields are 0 (not configured)
    // OR where they don't have totalReceivedFees despite having data
    const projectsWithoutConfig = await FinanceProject.find({
      $or: [
        {
          profitMarginPercent: 0,
          drawingPercent: 0,
          documentsPercent: 0,
          siteVisitPercent: 0,
          marketingAndMiscPercent: 0,
          officeManagementPercent: 0
        },
        {
          profitMarginPercent: { $exists: false },
          drawingPercent: { $exists: false }
        }
      ]
    });
    
    console.log(`\n📊 Found ${projectsWithoutConfig.length} projects without expense distribution`);
    
    if (projectsWithoutConfig.length === 0) {
      console.log('✅ All projects already have expense distribution configured!');
      return { updated: 0, projects: [] };
    }
    
    const activeDefaults = await getActiveDefaultPercentages();
    const updatedProjects = [];
    
    console.log('\n📝 Applying default percentages:');
    console.log(`   - Profit Margin: ${activeDefaults.profitMarginPercent}%`);
    console.log(`   - Drawing: ${activeDefaults.drawingPercent}%`);
    console.log(`   - Documents: ${activeDefaults.documentsPercent}%`);
    console.log(`   - Site Visit: ${activeDefaults.siteVisitPercent}%`);
    console.log(`   - Marketing & Misc: ${activeDefaults.marketingAndMiscPercent}%`);
    console.log(`   - Office Management: ${activeDefaults.officeManagementPercent}%`);
    console.log(`   - Total: ${Object.values(activeDefaults).reduce((a, b) => a + b, 0)}%\n`);
    
    // Update each project
    for (const project of projectsWithoutConfig) {
      try {
        // Load the full project document
        const projectDoc = await FinanceProject.findById(project._id);
        
        if (!projectDoc) {
          console.log(`⚠️  Project ${project.projectNumber} not found, skipping...`);
          continue;
        }
        
        // Apply active default percentages
        projectDoc.profitMarginPercent = activeDefaults.profitMarginPercent;
        projectDoc.drawingPercent = activeDefaults.drawingPercent;
        projectDoc.documentsPercent = activeDefaults.documentsPercent;
        projectDoc.siteVisitPercent = activeDefaults.siteVisitPercent;
        projectDoc.marketingAndMiscPercent = activeDefaults.marketingAndMiscPercent;
        projectDoc.officeManagementPercent = activeDefaults.officeManagementPercent;
        
        // If project has totalReceivedFees but no payments array, create one
        if (projectDoc.totalReceivedFees > 0 && (!projectDoc.payments || projectDoc.payments.length === 0)) {
          console.log(`   📄 Creating payment entry for ${projectDoc.projectName} (₹${projectDoc.totalReceivedFees.toLocaleString('en-IN')})`);
          projectDoc.payments = [{
            date: new Date(),
            mode: 'Cash',
            chequeNeftNumber: '',
            amount: projectDoc.totalReceivedFees
          }];
        }
        
        // Save the project - this will trigger pre-save hooks to calculate amounts
        const updatedProject = await projectDoc.save();
        
        // Calculate the amounts based on received fees
        const receivedFees = updatedProject.totalReceivedFees || 0;
        const associateAmount = updatedProject.totalAssociateAmount || 0;
        const amountForExpenses = receivedFees - associateAmount;
        
        console.log(`✅ Updated: ${updatedProject.projectName} (${updatedProject.projectNumber})`);
        console.log(`   Finalized Fees: ₹${(updatedProject.finalizedFees || 0).toLocaleString('en-IN')}`);
        console.log(`   Total Received: ₹${receivedFees.toLocaleString('en-IN')}`);
        console.log(`   Remaining: ₹${((updatedProject.finalizedFees || 0) - receivedFees).toLocaleString('en-IN')}`);
        console.log(`   Associate Share: ₹${associateAmount.toLocaleString('en-IN')}`);
        console.log(`   Amount for Expenses: ₹${amountForExpenses.toLocaleString('en-IN')}`);
        console.log(`   Calculated Amounts:`);
        console.log(`     - Profit Margin (${activeDefaults.profitMarginPercent}%): ₹${(updatedProject.profitMargin || 0).toLocaleString('en-IN')}`);
        console.log(`     - Drawing (${activeDefaults.drawingPercent}%): ₹${(updatedProject.drawing || 0).toLocaleString('en-IN')}`);
        console.log(`     - Documents (${activeDefaults.documentsPercent}%): ₹${(updatedProject.documents || 0).toLocaleString('en-IN')}`);
        console.log(`     - Site Visit (${activeDefaults.siteVisitPercent}%): ₹${(updatedProject.siteVisit || 0).toLocaleString('en-IN')}`);
        console.log(`     - Marketing & Misc (${activeDefaults.marketingAndMiscPercent}%): ₹${(updatedProject.marketingAndMisc || 0).toLocaleString('en-IN')}`);
        console.log(`     - Office Management (${activeDefaults.officeManagementPercent}%): ₹${(updatedProject.officeManagement || 0).toLocaleString('en-IN')}\n`);
        
        updatedProjects.push({
          projectNumber: updatedProject.projectNumber,
          projectName: updatedProject.projectName,
          finalizedFees: updatedProject.finalizedFees || 0,
          totalReceivedFees: receivedFees,
          remaining: (updatedProject.finalizedFees || 0) - receivedFees,
          amountForExpenses: amountForExpenses
        });
        
      } catch (error) {
        console.error(`❌ Error updating project ${project.projectNumber}:`, error.message);
        console.error(error.stack);
      }
    }
    
    console.log(`\n✨ Successfully updated ${updatedProjects.length} out of ${projectsWithoutConfig.length} projects`);
    
    return {
      updated: updatedProjects.length,
      projects: updatedProjects,
      appliedPercentages: activeDefaults
    };
    
  } catch (error) {
    console.error('❌ Error in applyDefaultPercentages:', error);
    throw error;
  }
}

// Run as standalone script if executed directly
if (require.main === module) {
  const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tricrm';
  
  mongoose.connect(MONGODB_URI)
    .then(() => {
      console.log('✅ Connected to MongoDB');
      return applyDefaultPercentages();
    })
    .then((result) => {
      console.log('\n🎉 Done!');
      console.log(`Total projects updated: ${result.updated}`);
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { applyDefaultPercentages, DEFAULT_PERCENTAGES };
