import { buildAgentGraph } from "../graph/AgentGraph";
import { aiLogger } from "../utils/logger";
import { config } from "dotenv";
config({ path: "../../apps/backend/.env" }); // Load API keys

const runTests = async () => {
  const graph = buildAgentGraph();

  console.log("\n======================================");
  console.log("   STEP 22: RUNNING TEST SCENARIOS    ");
  console.log("======================================\n");

  try {
    console.log("\n--- TEST 1: Wallet empty (No assets) ---");
    await graph.invoke({ walletAddress: "0xempty", userRequest: "Check my portfolio" });

    console.log("\n--- TEST 2: Single Token (100% ETH) ---");
    await graph.invoke({ walletAddress: "0xsingle", userRequest: "Evaluate my risk" });

    console.log("\n--- TEST 3: Highly diversified wallet ---");
    await graph.invoke({ walletAddress: "0xdiverse", userRequest: "Should I swap anything?" });

    console.log("\n--- TEST 4: Unknown token ---");
    await graph.invoke({ walletAddress: "0xunknown", userRequest: "Analyze my obscure token" });

    console.log("\n--- TEST 5: Gas API unavailable ---");
    await graph.invoke({ walletAddress: "0xnormal", userRequest: "test_gas_fail" });
    
    console.log("\n✅ ALL TESTS COMPLETED SUCCESSFULLY");
  } catch (error) {
    console.error("❌ TEST FAILED:", error);
  }
};

runTests();
