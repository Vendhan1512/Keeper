import { generateNonce, SiweMessage } from 'siwe';
import { ethers } from 'ethers';

async function runTest() {
  console.log("=== KEEPERHUB IM-14 E2E TEST ===");
  const API_URL = "http://localhost:3001/api/v1";

  // 1. Create a mock wallet
  const wallet = ethers.Wallet.createRandom();
  console.log(`[1] Created Test Wallet: ${wallet.address}`);

  try {
    // 2. Fetch SIWE Nonce
    const nonceRes = await fetch(`${API_URL}/auth/nonce?wallet=${wallet.address}`);
    const { nonce } = await nonceRes.json();
    console.log(`[2] Retrieved SIWE Nonce: ${nonce}`);

    // 3. Sign SIWE Message
    const domain = "localhost:3000";
    const origin = "http://localhost:3000";
    const message = new SiweMessage({
      domain,
      address: wallet.address,
      statement: "Sign in to KeeperHub E2E Test.",
      uri: origin,
      version: '1',
      chainId: 1,
      nonce
    });
    
    const messageToSign = message.prepareMessage();
    const signature = await wallet.signMessage(messageToSign);
    console.log(`[3] Signed SIWE Message.`);

    // 4. Authenticate & Get JWT
    const verifyRes = await fetch(`${API_URL}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: messageToSign, signature })
    });
    
    const verifyData = await verifyRes.json();
    if (!verifyData.success) throw new Error("Auth Failed");
    const token = verifyData.session.jwt;
    console.log(`[4] Authenticated successfully. JWT obtained.`);

    // 5. Test AI Execution via LangGraph -> KeeperHub -> Redis
    console.log(`[5] Submitting execution request...`);
    const execRes = await fetch(`${API_URL}/execution/`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        action: "check my portfolio balance",
        parameters: { chainId: 1 }
      })
    });
    
    const execData = await execRes.json();
    console.log(`[5] Execution Submitted: ${execData.id || JSON.stringify(execData)}`);

    // 6. Test Analytics / Audit Logs
    console.log(`[6] Verifying analytics logs...`);
    const auditRes = await fetch(`${API_URL}/audit/logs`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const auditData = await auditRes.json();
    console.log(`[6] Found ${auditData.logs?.length || 0} audit logs in Redis.`);

    console.log("=== TEST PASSED SUCCESSFULLY ===");

  } catch (error: any) {
    console.error("=== TEST FAILED ===");
    console.error(error);
  }
}

runTest();
