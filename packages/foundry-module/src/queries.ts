import { MODULE_ID } from './constants.js';
import { FoundryDataAccess } from './data-access.js';
import { ComfyUIManager } from './comfyui-manager.js';

export class QueryHandlers {
  public dataAccess: FoundryDataAccess;
  private comfyuiManager: ComfyUIManager;

  constructor() {
    this.dataAccess = new FoundryDataAccess();
    this.comfyuiManager = new ComfyUIManager();
  }

  /**
   * SECURITY: Validate GM access - returns silent failure for non-GM users
   */
  private validateGMAccess(): { allowed: boolean; error?: any } {
    if (!game.user?.isGM) {
      // Silent failure - no error message for non-GM users
      return { allowed: false };
    }
    return { allowed: true };
  }

  /**
   * Register all query handlers in CONFIG.queries
   */
  registerHandlers(): void {
    const modulePrefix = MODULE_ID;

    // Character/Actor queries
    CONFIG.queries[`${modulePrefix}.getCharacterInfo`] = this.handleGetCharacterInfo.bind(this);
    CONFIG.queries[`${modulePrefix}.listActors`] = this.handleListActors.bind(this);

    // Compendium queries
    CONFIG.queries[`${modulePrefix}.searchCompendium`] = this.handleSearchCompendium.bind(this);
    CONFIG.queries[`${modulePrefix}.listCreaturesByCriteria`] = this.handleListCreaturesByCriteria.bind(this);
    CONFIG.queries[`${modulePrefix}.getAvailablePacks`] = this.handleGetAvailablePacks.bind(this);

    // Scene queries
    CONFIG.queries[`${modulePrefix}.getActiveScene`] = this.handleGetActiveScene.bind(this);
    CONFIG.queries[`${modulePrefix}.list-scenes`] = this.handleListScenes.bind(this);
    CONFIG.queries[`${modulePrefix}.switch-scene`] = this.handleSwitchScene.bind(this);
    CONFIG.queries[`${modulePrefix}.createScene`] = this.handleCreateScene.bind(this);
    CONFIG.queries[`${modulePrefix}.updateScene`] = this.handleUpdateScene.bind(this);
    CONFIG.queries[`${modulePrefix}.deleteScene`] = this.handleDeleteScene.bind(this);
    CONFIG.queries[`${modulePrefix}.duplicateScene`] = this.handleDuplicateScene.bind(this);
    CONFIG.queries[`${modulePrefix}.addTokenToScene`] = this.handleAddTokenToScene.bind(this);
    CONFIG.queries[`${modulePrefix}.configureLights`] = this.handleConfigureLights.bind(this);

    // World queries
    CONFIG.queries[`${modulePrefix}.getWorldInfo`] = this.handleGetWorldInfo.bind(this);

    // Utility queries
    CONFIG.queries[`${modulePrefix}.ping`] = this.handlePing.bind(this);

    // Phase 2 & 3: Write operation queries
    CONFIG.queries[`${modulePrefix}.createActorFromCompendium`] = this.handleCreateActorFromCompendium.bind(this);
    CONFIG.queries[`${modulePrefix}.getCompendiumDocumentFull`] = this.handleGetCompendiumDocumentFull.bind(this);
    CONFIG.queries[`${modulePrefix}.addActorsToScene`] = this.handleAddActorsToScene.bind(this);
    CONFIG.queries[`${modulePrefix}.validateWritePermissions`] = this.handleValidateWritePermissions.bind(this);
    CONFIG.queries[`${modulePrefix}.createJournalEntry`] = this.handleCreateJournalEntry.bind(this);
    CONFIG.queries[`${modulePrefix}.listJournals`] = this.handleListJournals.bind(this);
    CONFIG.queries[`${modulePrefix}.getJournalContent`] = this.handleGetJournalContent.bind(this);
    CONFIG.queries[`${modulePrefix}.getJournalPageContent`] = this.handleGetJournalPageContent.bind(this);
    CONFIG.queries[`${modulePrefix}.updateJournalContent`] = this.handleUpdateJournalContent.bind(this);
    CONFIG.queries[`${modulePrefix}.createJournalFolder`] = this.handleCreateJournalFolder.bind(this);
    CONFIG.queries[`${modulePrefix}.moveJournals`] = this.handleMoveJournals.bind(this);
    CONFIG.queries[`${modulePrefix}.deleteJournals`] = this.handleDeleteJournals.bind(this);
    CONFIG.queries[`${modulePrefix}.searchJournalsAdvanced`] = this.handleSearchJournalsAdvanced.bind(this);
    CONFIG.queries[`${modulePrefix}.duplicateJournal`] = this.handleDuplicateJournal.bind(this);

    // Phase 4: Dice roll queries
    CONFIG.queries[`${modulePrefix}.request-player-rolls`] = this.handleRequestPlayerRolls.bind(this);

    // Phase 5.3: Chat and notifications
    CONFIG.queries[`${modulePrefix}.sendChatMessage`] = this.handleSendChatMessage.bind(this);
    CONFIG.queries[`${modulePrefix}.sendChatEmote`] = this.handleSendChatEmote.bind(this);
    CONFIG.queries[`${modulePrefix}.sendChatWhisper`] = this.handleSendChatWhisper.bind(this);
    CONFIG.queries[`${modulePrefix}.showNotification`] = this.handleShowNotification.bind(this);
    CONFIG.queries[`${modulePrefix}.clearChat`] = this.handleClearChat.bind(this);

    // Enhanced creature index for campaign analysis
    CONFIG.queries[`${modulePrefix}.getEnhancedCreatureIndex`] = this.handleGetEnhancedCreatureIndex.bind(this);
    
    // Campaign management queries
    CONFIG.queries[`${modulePrefix}.updateCampaignProgress`] = this.handleUpdateCampaignProgress.bind(this);


    // Phase 6: Actor ownership management
    CONFIG.queries[`${modulePrefix}.setActorOwnership`] = this.handleSetActorOwnership.bind(this);
    CONFIG.queries[`${modulePrefix}.getActorOwnership`] = this.handleGetActorOwnership.bind(this);
    CONFIG.queries[`${modulePrefix}.getFriendlyNPCs`] = this.handleGetFriendlyNPCs.bind(this);
    CONFIG.queries[`${modulePrefix}.getPartyCharacters`] = this.handleGetPartyCharacters.bind(this);
    CONFIG.queries[`${modulePrefix}.getConnectedPlayers`] = this.handleGetConnectedPlayers.bind(this);
    CONFIG.queries[`${modulePrefix}.findPlayers`] = this.handleFindPlayers.bind(this);
    CONFIG.queries[`${modulePrefix}.findActor`] = this.handleFindActor.bind(this);

    // Currency management queries
    CONFIG.queries[`${modulePrefix}.actor:add-currency`] = this.handleAddCurrency.bind(this);
    CONFIG.queries[`${modulePrefix}.actor:remove-currency`] = this.handleRemoveCurrency.bind(this);
    CONFIG.queries[`${modulePrefix}.actor:transfer-currency`] = this.handleTransferCurrency.bind(this);
    CONFIG.queries[`${modulePrefix}.actor:get-wealth`] = this.handleGetWealth.bind(this);

    // Token manipulation queries
    CONFIG.queries[`${modulePrefix}.moveToken`] = this.handleMoveToken.bind(this);
    CONFIG.queries[`${modulePrefix}.updateToken`] = this.handleUpdateToken.bind(this);
    CONFIG.queries[`${modulePrefix}.deleteTokens`] = this.handleDeleteTokens.bind(this);
    CONFIG.queries[`${modulePrefix}.getTokenDetails`] = this.handleGetTokenDetails.bind(this);
    CONFIG.queries[`${modulePrefix}.toggleTokenCondition`] = this.handleToggleTokenCondition.bind(this);
    CONFIG.queries[`${modulePrefix}.getAvailableConditions`] = this.handleGetAvailableConditions.bind(this);
    CONFIG.queries[`${modulePrefix}.delete-multiple-tokens`] = this.handleDeleteMultipleTokens.bind(this);
    CONFIG.queries[`${modulePrefix}.toggle-token-visibility`] = this.handleToggleTokenVisibility.bind(this);
    CONFIG.queries[`${modulePrefix}.update-token-bar`] = this.handleUpdateTokenBar.bind(this);
    CONFIG.queries[`${modulePrefix}.select-tokens`] = this.handleSelectTokens.bind(this);

    // Actor attributes and effects queries
    CONFIG.queries[`${modulePrefix}.updateActorAttributes`] = this.handleUpdateActorAttributes.bind(this);
    CONFIG.queries[`${modulePrefix}.healActor`] = this.handleHealActor.bind(this);
    CONFIG.queries[`${modulePrefix}.damageActor`] = this.handleDamageActor.bind(this);
    CONFIG.queries[`${modulePrefix}.applyActorEffect`] = this.handleApplyActorEffect.bind(this);
    CONFIG.queries[`${modulePrefix}.removeActorEffect`] = this.handleRemoveActorEffect.bind(this);
    CONFIG.queries[`${modulePrefix}.listActorEffects`] = this.handleListActorEffects.bind(this);

    // Combat tracker queries
    CONFIG.queries[`${modulePrefix}.combat:create`] = this.handleCreateCombat.bind(this);
    CONFIG.queries[`${modulePrefix}.combat:add-combatant`] = this.handleAddCombatant.bind(this);
    CONFIG.queries[`${modulePrefix}.combat:remove-combatant`] = this.handleRemoveCombatant.bind(this);
    CONFIG.queries[`${modulePrefix}.combat:update-initiative`] = this.handleUpdateInitiative.bind(this);
    CONFIG.queries[`${modulePrefix}.combat:next-turn`] = this.handleNextTurn.bind(this);
    CONFIG.queries[`${modulePrefix}.combat:end`] = this.handleEndCombat.bind(this);

    // Map generation queries (hybrid architecture)
    CONFIG.queries[`${modulePrefix}.generate-map`] = this.handleGenerateMap.bind(this);
    CONFIG.queries[`${modulePrefix}.check-map-status`] = this.handleCheckMapStatus.bind(this);
    CONFIG.queries[`${modulePrefix}.cancel-map-job`] = this.handleCancelMapJob.bind(this);
    CONFIG.queries[`${modulePrefix}.upload-generated-map`] = this.handleUploadGeneratedMap.bind(this);

    // Item usage queries
    CONFIG.queries[`${modulePrefix}.useItem`] = this.handleUseItem.bind(this);

    // Character search queries
    CONFIG.queries[`${modulePrefix}.searchCharacterItems`] = this.handleSearchCharacterItems.bind(this);

    // Actor inventory queries
    CONFIG.queries[`${modulePrefix}.addItemToActor`] = this.handleAddItemToActor.bind(this);
    CONFIG.queries[`${modulePrefix}.removeItemFromActor`] = this.handleRemoveItemFromActor.bind(this);
    CONFIG.queries[`${modulePrefix}.updateActorItem`] = this.handleUpdateActorItem.bind(this);
    CONFIG.queries[`${modulePrefix}.transferItemBetweenActors`] = this.handleTransferItemBetweenActors.bind(this);

    // Level-up queries
    CONFIG.queries[`${modulePrefix}.levelUp`] = this.handleLevelUp.bind(this);
    CONFIG.queries[`${modulePrefix}.grantXP`] = this.handleGrantXP.bind(this);
    CONFIG.queries[`${modulePrefix}.addClassFeature`] = this.handleAddClassFeature.bind(this);
    CONFIG.queries[`${modulePrefix}.learnSpell`] = this.handleLearnSpell.bind(this);

    // Macro queries
    CONFIG.queries[`${modulePrefix}.createMacro`] = this.handleCreateMacro.bind(this);
    CONFIG.queries[`${modulePrefix}.executeMacro`] = this.handleExecuteMacro.bind(this);
    CONFIG.queries[`${modulePrefix}.listMacros`] = this.handleListMacros.bind(this);
    CONFIG.queries[`${modulePrefix}.updateMacro`] = this.handleUpdateMacro.bind(this);
    CONFIG.queries[`${modulePrefix}.deleteMacro`] = this.handleDeleteMacro.bind(this);

    // Roll table queries
    CONFIG.queries[`${modulePrefix}.rolltable:roll`] = this.handleRollTableRoll.bind(this);
    CONFIG.queries[`${modulePrefix}.rolltable:list`] = this.handleRollTableList.bind(this);
    CONFIG.queries[`${modulePrefix}.rolltable:create`] = this.handleRollTableCreate.bind(this);
    CONFIG.queries[`${modulePrefix}.rolltable:add-result`] = this.handleRollTableAddResult.bind(this);
    CONFIG.queries[`${modulePrefix}.rolltable:delete`] = this.handleRollTableDelete.bind(this);

    // Phase 7: Token manipulation queries
    CONFIG.queries[`${modulePrefix}.move-token`] = this.handleMoveToken.bind(this);
    CONFIG.queries[`${modulePrefix}.update-token`] = this.handleUpdateToken.bind(this);
    CONFIG.queries[`${modulePrefix}.delete-tokens`] = this.handleDeleteTokens.bind(this);
    CONFIG.queries[`${modulePrefix}.get-token-details`] = this.handleGetTokenDetails.bind(this);
    CONFIG.queries[`${modulePrefix}.toggle-token-condition`] = this.handleToggleTokenCondition.bind(this);
    CONFIG.queries[`${modulePrefix}.get-available-conditions`] = this.handleGetAvailableConditions.bind(this);

  }

  /**
   * Unregister all query handlers
   */
  unregisterHandlers(): void {
    const modulePrefix = MODULE_ID;
    const keysToRemove = Object.keys(CONFIG.queries).filter(key => key.startsWith(modulePrefix));
    
    for (const key of keysToRemove) {
      delete CONFIG.queries[key];
    }

  }

  /**
   * Handle query requests from other parts of the module
   */
  async handleQuery(queryName: string, data: any): Promise<any> {
    try {
      const handler = CONFIG.queries[queryName];
      if (!handler || typeof handler !== 'function') {
        throw new Error(`Query handler not found: ${queryName}`);
      }

      return await handler(data);
    } catch (error) {
      console.error(`[${MODULE_ID}] Query failed: ${queryName}`, error);
      return { 
        error: error instanceof Error ? error.message : 'Unknown error',
        success: false 
      };
    }
  }

  /**
   * Handle character information request
   */
  private async handleGetCharacterInfo(data: { characterName?: string; characterId?: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      const identifier = data.characterName || data.characterId;
      if (!identifier) {
        throw new Error('characterName or characterId is required');
      }

      return await this.dataAccess.getCharacterInfo(identifier);
    } catch (error) {
      throw new Error(`Failed to get character info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list actors request
   */
  private async handleListActors(data: { type?: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      const actors = await this.dataAccess.listActors();
      
      // Filter by type if specified
      if (data.type) {
        return actors.filter(actor => actor.type === data.type);
      }

      return actors;
    } catch (error) {
      throw new Error(`Failed to list actors: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle compendium search request
   */
  private async handleSearchCompendium(data: { 
    query: string; 
    packType?: string;
    filters?: {
      challengeRating?: number | { min?: number; max?: number };
      creatureType?: string;
      size?: string;
      alignment?: string;
      hasLegendaryActions?: boolean;
      spellcaster?: boolean;
    }
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      // Add better parameter validation
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid data parameter structure');
      }

      if (!data.query || typeof data.query !== 'string') {
        throw new Error('query parameter is required and must be a string');
      }


      return await this.dataAccess.searchCompendium(data.query, data.packType, data.filters);
    } catch (error) {
      throw new Error(`Failed to search compendium: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list creatures by criteria request
   */
  private async handleListCreaturesByCriteria(data: {
    challengeRating?: number | { min?: number; max?: number };
    creatureType?: string;
    size?: string;
    hasSpells?: boolean;
    hasLegendaryActions?: boolean;
    limit?: number;
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();


      const result = await this.dataAccess.listCreaturesByCriteria(data);
      
      // Handle the new format with search summary
      return {
        response: result
      };
    } catch (error) {
      throw new Error(`Failed to list creatures by criteria: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get available packs request
   */
  private async handleGetAvailablePacks(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.getAvailablePacks();
    } catch (error) {
      throw new Error(`Failed to get available packs: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get active scene request
   */
  private async handleGetActiveScene(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.getActiveScene();
    } catch (error) {
      throw new Error(`Failed to get active scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get world info request
   */
  private async handleGetWorldInfo(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.getWorldInfo();
    } catch (error) {
      throw new Error(`Failed to get world info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle ping request
   */
  private async handlePing(): Promise<any> {
    return {
      status: 'ok',
      timestamp: Date.now(),
      module: MODULE_ID,
      foundryVersion: game.version,
      worldId: game.world?.id,
      userId: game.user?.id,
    };
  }

  /**
   * Get list of all registered query methods
   */
  getRegisteredMethods(): string[] {
    const modulePrefix = MODULE_ID;
    return Object.keys(CONFIG.queries)
      .filter(key => key.startsWith(modulePrefix))
      .map(key => key.replace(`${modulePrefix}.`, ''));
  }

  /**
   * Test if a specific query handler is registered
   */
  isMethodRegistered(method: string): boolean {
    const queryKey = `${MODULE_ID}.${method}`;
    return queryKey in CONFIG.queries && typeof CONFIG.queries[queryKey] === 'function';
  }

  // ===== PHASE 2: WRITE OPERATION HANDLERS =====

  /**
   * Handle actor creation from specific compendium entry
   */
  private async handleCreateActorFromCompendium(data: {
    packId: string;
    itemId: string;
    customNames?: string[] | undefined;
    quantity?: number | undefined;
    addToScene?: boolean | undefined;
    placement?: {
      type: 'random' | 'grid' | 'center' | 'coordinates';
      coordinates?: { x: number; y: number }[];
    } | undefined;
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      // Clean interface - direct pack/item reference only
      const requestData: any = {
        packId: data.packId,
        itemId: data.itemId,
        customNames: data.customNames || [],
        quantity: data.quantity || 1,
        addToScene: data.addToScene || false,
      };
      
      if (data.placement) {
        requestData.placement = data.placement;
      }
      
      return await this.dataAccess.createActorFromCompendiumEntry(requestData);
    } catch (error) {
      throw new Error(`Failed to create actor from compendium: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get compendium document full request
   */
  private async handleGetCompendiumDocumentFull(data: {
    packId: string;
    documentId: string;
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.packId) {
        throw new Error('packId is required');
      }

      if (!data.documentId) {
        throw new Error('documentId is required');
      }

      return await this.dataAccess.getCompendiumDocumentFull(data.packId, data.documentId);
    } catch (error) {
      throw new Error(`Failed to get compendium document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle add actors to scene request
   */
  private async handleAddActorsToScene(data: {
    actorIds: string[];
    placement?: 'random' | 'grid' | 'center';
    hidden?: boolean;
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorIds || !Array.isArray(data.actorIds) || data.actorIds.length === 0) {
        throw new Error('actorIds array is required and must not be empty');
      }

      return await this.dataAccess.addActorsToScene({
        actorIds: data.actorIds,
        placement: data.placement || 'random',
        hidden: data.hidden || false,
      });
    } catch (error) {
      throw new Error(`Failed to add actors to scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle validate write permissions request
   */
  private async handleValidateWritePermissions(data: {
    operation: 'createActor' | 'modifyScene';
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.operation) {
        throw new Error('operation is required');
      }

      return await this.dataAccess.validateWritePermissions(data.operation);
    } catch (error) {
      throw new Error(`Failed to validate write permissions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle journal entry creation
   */
  async handleCreateJournalEntry(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      if (!data.name) {
        throw new Error('name is required');
      }
      if (!data.content) {
        throw new Error('content is required');
      }

      return await this.dataAccess.createJournalEntry({
        name: data.name,
        content: data.content,
        additionalPages: data.additionalPages,
      });
    } catch (error) {
      throw new Error(`Failed to create journal entry: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list journals request
   */
  async handleListJournals(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.listJournals();
    } catch (error) {
      throw new Error(`Failed to list journals: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get journal content request
   */
  async handleGetJournalContent(data: { journalId: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.journalId) {
        throw new Error('journalId is required');
      }

      return await this.dataAccess.getJournalContent(data.journalId);
    } catch (error) {
      throw new Error(`Failed to get journal content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get specific journal page content request
   */
  async handleGetJournalPageContent(data: { journalId: string; pageId: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.journalId) {
        throw new Error('journalId is required');
      }
      if (!data.pageId) {
        throw new Error('pageId is required');
      }

      return await this.dataAccess.getJournalPageContent(data.journalId, data.pageId);
    } catch (error) {
      throw new Error(`Failed to get journal page content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update journal content request
   */
  async handleUpdateJournalContent(data: { journalId: string; content: string; pageId?: string; newPageName?: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.journalId) {
        throw new Error('journalId is required');
      }
      if (!data.content) {
        throw new Error('content is required');
      }

      const updateRequest: { journalId: string; content: string; pageId?: string | undefined; newPageName?: string | undefined } = {
        journalId: data.journalId,
        content: data.content,
      };
      if (data.pageId) updateRequest.pageId = data.pageId;
      if (data.newPageName) updateRequest.newPageName = data.newPageName;

      return await this.dataAccess.updateJournalContent(updateRequest);
    } catch (error) {
      throw new Error(`Failed to update journal content: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle journal folder creation
   */
  async handleCreateJournalFolder(data: { name: string; parentFolderId?: string; color?: string; sorting?: 'a' | 'm' }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.name) {
        throw new Error('name is required');
      }

      return await this.dataAccess.createJournalFolder(data);
    } catch (error) {
      throw new Error(`Failed to create journal folder: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle moving journal entries
   */
  async handleMoveJournals(data: { entryIds: string[]; targetFolderId?: string; sort?: number }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!Array.isArray(data.entryIds) || data.entryIds.length === 0) {
        throw new Error('entryIds is required and must be a non-empty array');
      }

      return await this.dataAccess.moveJournals(data);
    } catch (error) {
      throw new Error(`Failed to move journals: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle deleting journal entries
   */
  async handleDeleteJournals(data: { entryIds: string[]; recursive?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!Array.isArray(data.entryIds) || data.entryIds.length === 0) {
        throw new Error('entryIds is required and must be a non-empty array');
      }

      return await this.dataAccess.deleteJournals(data);
    } catch (error) {
      throw new Error(`Failed to delete journals: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle advanced journal search
   */
  async handleSearchJournalsAdvanced(data: { query: string; folderId?: string; includeContent?: boolean; limit?: number }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.query) {
        throw new Error('query is required');
      }

      return await this.dataAccess.searchJournalsAdvanced(data);
    } catch (error) {
      throw new Error(`Failed to search journals: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle duplicating a journal entry
   */
  async handleDuplicateJournal(data: { entryId: string; newName?: string; targetFolderId?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.entryId) {
        throw new Error('entryId is required');
      }

      return await this.dataAccess.duplicateJournal(data);
    } catch (error) {
      throw new Error(`Failed to duplicate journal: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle request player rolls - creates interactive roll buttons in chat
   */
  async handleRequestPlayerRolls(data: {
    rollType: string;
    rollTarget: string;
    targetPlayer: string;
    isPublic: boolean;
    rollModifier: string;
    flavor: string;
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.rollType || !data.rollTarget || !data.targetPlayer) {
        throw new Error('rollType, rollTarget, and targetPlayer are required');
      }

      return await this.dataAccess.requestPlayerRolls(data);
    } catch (error) {
      throw new Error(`Failed to request player rolls: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle send chat message request
   */
  async handleSendChatMessage(data: {
    content: string;
    speaker?: { actor?: string; alias?: string; token?: string };
    type?: 'ic' | 'ooc' | 'emote';
    whisper?: string[];
    flavor?: string;
    roll?: { formula: string };
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (typeof data.content !== 'string') {
        throw new Error('content is required and must be a string');
      }

      return await this.dataAccess.sendChatMessage(data);
    } catch (error) {
      throw new Error(`Failed to send chat message: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle send emote request
   */
  async handleSendChatEmote(data: { content: string; speaker?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.content || typeof data.content !== 'string') {
        throw new Error('content is required and must be a string');
      }

      return await this.dataAccess.sendEmote(data);
    } catch (error) {
      throw new Error(`Failed to send emote: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle send whisper request
   */
  async handleSendChatWhisper(data: { content: string; recipients: string[]; speaker?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.content || typeof data.content !== 'string') {
        throw new Error('content is required and must be a string');
      }
      if (!Array.isArray(data.recipients) || data.recipients.length === 0) {
        throw new Error('recipients is required and must be a non-empty array');
      }

      return await this.dataAccess.sendWhisper(data);
    } catch (error) {
      throw new Error(`Failed to send whisper: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle show notification request
   */
  async handleShowNotification(data: { message: string; type?: 'info' | 'warning' | 'error'; permanent?: boolean; console?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.message || typeof data.message !== 'string') {
        throw new Error('message is required and must be a string');
      }

      return await this.dataAccess.showNotification(data);
    } catch (error) {
      throw new Error(`Failed to show notification: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle clear chat request
   */
  async handleClearChat(data: { confirm: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (data.confirm !== true) {
        throw new Error('Must pass confirm=true to clear chat');
      }

      return await this.dataAccess.clearChat(data);
    } catch (error) {
      throw new Error(`Failed to clear chat: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get enhanced creature index request
   */
  async handleGetEnhancedCreatureIndex(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.getEnhancedCreatureIndex();
    } catch (error) {
      throw new Error(`Failed to get enhanced creature index: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle campaign progress update request
   */
  async handleUpdateCampaignProgress(data: { campaignId: string; partId: string; newStatus: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      // For now, this is a pass-through to the MCP server
      // In the future, campaign data might be stored in Foundry world flags
      // Currently, the campaign dashboard regeneration happens server-side
      

      return {
        success: true,
        message: `Campaign progress updated: ${data.partId} is now ${data.newStatus}`,
        campaignId: data.campaignId,
        partId: data.partId,
        newStatus: data.newStatus
      };

    } catch (error) {
      throw new Error(`Failed to update campaign progress: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle set actor ownership request
   */
  async handleSetActorOwnership(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId || !data.userId || data.permission === undefined) {
        throw new Error('actorId, userId, and permission are required');
      }

      return await this.dataAccess.setActorOwnership(data);
    } catch (error) {
      throw new Error(`Failed to set actor ownership: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get actor ownership request
   */
  async handleGetActorOwnership(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.getActorOwnership(data);
    } catch (error) {
      throw new Error(`Failed to get actor ownership: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle add currency request
   */
  async handleAddCurrency(data: { actorId: string; currency: Record<string, number> }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }
      if (!data.currency || typeof data.currency !== 'object') {
        throw new Error('currency is required');
      }

      return await this.dataAccess.addCurrency(data);
    } catch (error) {
      throw new Error(`Failed to add currency: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle remove currency request
   */
  async handleRemoveCurrency(data: { actorId: string; currency: Record<string, number>; force?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }
      if (!data.currency || typeof data.currency !== 'object') {
        throw new Error('currency is required');
      }

      return await this.dataAccess.removeCurrency(data);
    } catch (error) {
      throw new Error(`Failed to remove currency: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle transfer currency request
   */
  async handleTransferCurrency(data: { fromActorId: string; toActorId: string; currency: Record<string, number>; force?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.fromActorId || !data.toActorId) {
        throw new Error('fromActorId and toActorId are required');
      }
      if (!data.currency || typeof data.currency !== 'object') {
        throw new Error('currency is required');
      }

      return await this.dataAccess.transferCurrency(data);
    } catch (error) {
      throw new Error(`Failed to transfer currency: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get wealth request
   */
  async handleGetWealth(data: { actorId: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }

      return await this.dataAccess.getWealth(data);
    } catch (error) {
      throw new Error(`Failed to get wealth: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get friendly NPCs request
   */
  async handleGetFriendlyNPCs(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.getFriendlyNPCs();
    } catch (error) {
      throw new Error(`Failed to get friendly NPCs: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get party characters request
   */
  async handleGetPartyCharacters(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.getPartyCharacters();
    } catch (error) {
      throw new Error(`Failed to get party characters: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get connected players request
   */
  async handleGetConnectedPlayers(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.getConnectedPlayers();
    } catch (error) {
      throw new Error(`Failed to get connected players: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle find players request
   */
  async handleFindPlayers(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.identifier) {
        throw new Error('identifier is required');
      }

      return await this.dataAccess.findPlayers(data);
    } catch (error) {
      throw new Error(`Failed to find players: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle find actor request
   */
  async handleFindActor(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.identifier) {
        throw new Error('identifier is required');
      }

      return await this.dataAccess.findActor(data);
    } catch (error) {
      throw new Error(`Failed to find actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update actor attributes request
   */
  async handleUpdateActorAttributes(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId || !data.updates) {
        throw new Error('actorId and updates are required');
      }

      return await this.dataAccess.updateActorAttributes(data);
    } catch (error) {
      throw new Error(`Failed to update actor attributes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle heal actor request
   */
  async handleHealActor(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId || data.amount === undefined) {
        throw new Error('actorId and amount are required');
      }

      return await this.dataAccess.healActor(data);
    } catch (error) {
      throw new Error(`Failed to heal actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle damage actor request
   */
  async handleDamageActor(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId || data.amount === undefined) {
        throw new Error('actorId and amount are required');
      }

      return await this.dataAccess.damageActor(data);
    } catch (error) {
      throw new Error(`Failed to damage actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle apply actor effect request
   */
  async handleApplyActorEffect(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId || !data.effectId) {
        throw new Error('actorId and effectId are required');
      }

      return await this.dataAccess.applyActorEffect(data);
    } catch (error) {
      throw new Error(`Failed to apply actor effect: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle remove actor effect request
   */
  async handleRemoveActorEffect(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId || !data.effectId) {
        throw new Error('actorId and effectId are required');
      }

      return await this.dataAccess.removeActorEffect(data);
    } catch (error) {
      throw new Error(`Failed to remove actor effect: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list actor effects request
   */
  async handleListActorEffects(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }

      return await this.dataAccess.listActorEffects(data);
    } catch (error) {
      throw new Error(`Failed to list actor effects: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list scenes request
   */
  private async handleListScenes(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.listScenes(data);
    } catch (error) {
      throw new Error(`Failed to list scenes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle switch scene request
   */
  private async handleSwitchScene(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.scene_identifier) {
        throw new Error('scene_identifier is required');
      }

      return await this.dataAccess.switchScene(data);
    } catch (error) {
      throw new Error(`Failed to switch scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle create scene request
   */
  private async handleCreateScene(data: { name: string; options?: Record<string, any> }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.name || typeof data.name !== 'string') {
        throw new Error('name is required and must be a string');
      }

      return await this.dataAccess.createScene(data);
    } catch (error) {
      throw new Error(`Failed to create scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update scene request
   */
  private async handleUpdateScene(data: { sceneId: string; updates: Record<string, any> }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.sceneId) {
        throw new Error('sceneId is required');
      }
      if (!data.updates || typeof data.updates !== 'object') {
        throw new Error('updates object is required');
      }

      return await this.dataAccess.updateScene(data);
    } catch (error) {
      throw new Error(`Failed to update scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle delete scene request
   */
  private async handleDeleteScene(data: { sceneId: string; confirm?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.sceneId) {
        throw new Error('sceneId is required');
      }

      return await this.dataAccess.deleteScene(data);
    } catch (error) {
      throw new Error(`Failed to delete scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle duplicate scene request
   */
  private async handleDuplicateScene(data: { sceneId: string; newName?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.sceneId) {
        throw new Error('sceneId is required');
      }

      return await this.dataAccess.duplicateScene(data);
    } catch (error) {
      throw new Error(`Failed to duplicate scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle add token to scene request
   */
  private async handleAddTokenToScene(data: {
    sceneId: string;
    actorId: string;
    position: { x: number; y: number };
    options?: { hidden?: boolean; elevation?: number; size?: number };
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.sceneId) {
        throw new Error('sceneId is required');
      }
      if (!data.actorId) {
        throw new Error('actorId is required');
      }
      if (typeof data.position?.x !== 'number' || typeof data.position?.y !== 'number') {
        throw new Error('position.x and position.y are required and must be numbers');
      }

      return await this.dataAccess.addTokenToScene(data);
    } catch (error) {
      throw new Error(`Failed to add token to scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle configure lights request
   */
  private async handleConfigureLights(data: {
    sceneId: string;
    action: 'add' | 'update' | 'remove';
    lightId?: string;
    lightData?: Record<string, any>;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.sceneId) {
        throw new Error('sceneId is required');
      }
      if (!data.action) {
        throw new Error('action is required');
      }

      return await this.dataAccess.configureLights(data);
    } catch (error) {
      throw new Error(`Failed to configure lights: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle map generation request - uses hybrid architecture
   */
  private async handleGenerateMap(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      if (!data.prompt || typeof data.prompt !== 'string') {
        throw new Error('Prompt is required and must be a string');
      }

      if (!data.scene_name || typeof data.scene_name !== 'string') {
        throw new Error('Scene name is required and must be a string');
      }

      // Get quality setting from module settings
      const quality = game.settings.get(MODULE_ID, 'mapGenQuality') || 'low';

      const params = {
        prompt: data.prompt.trim(),
        scene_name: data.scene_name.trim(),
        size: data.size || 'medium',
        grid_size: data.grid_size || 70,
        quality: quality
      };

      // Use ComfyUIManager to communicate with backend via WebSocket
      const response = await this.comfyuiManager.generateMap(params);
      const isSuccess = typeof response?.success === 'boolean' ? response.success : response?.status === 'success';

      if (!isSuccess) {
        const errorMessage = response?.error || response?.message || 'Map generation failed';
        return {
          error: errorMessage,
          success: false,
          status: response?.status ?? 'error'
        };
      }

      return {
        success: true,
        status: response?.status ?? 'success',
        jobId: response.jobId,
        message: response.message || 'Map generation started',
        estimatedTime: response.estimatedTime || '30-90 seconds'
      };

    } catch (error: any) {
      return {
        error: error.message,
        success: false
      };
    }
  }

  /**
   * Handle map status check request - uses hybrid architecture
   */
  private async handleCheckMapStatus(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      if (!data.job_id) {
        throw new Error('Job ID is required');
      }

      // Use ComfyUIManager to communicate with backend via WebSocket
      const response = await this.comfyuiManager.checkMapStatus(data);
      const isSuccess = typeof response?.success === 'boolean' ? response.success : response?.status === 'success';

      if (!isSuccess) {
        const errorMessage = response?.error || response?.message || 'Status check failed';
        return {
          error: errorMessage,
          success: false,
          status: response?.status ?? 'error'
        };
      }

      return {
        success: true,
        status: response?.status ?? 'success',
        job: response.job
      };

    } catch (error: any) {
      return {
        error: error.message,
        success: false
      };
    }
  }

  /**
   * Handle map job cancellation request - uses hybrid architecture
   */
  private async handleCancelMapJob(data: any): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      if (!data.job_id) {
        throw new Error('Job ID is required');
      }

      // Use ComfyUIManager to communicate with backend via WebSocket
      const response = await this.comfyuiManager.cancelMapJob(data);
      const isSuccess = typeof response?.success === 'boolean' ? response.success : response?.status === 'success';

      if (!isSuccess) {
        const errorMessage = response?.error || response?.message || 'Job cancellation failed';
        return {
          error: errorMessage,
          success: false,
          status: response?.status ?? 'error'
        };
      }

      return {
        success: true,
        status: response?.status ?? 'success',
        message: response.message || 'Job cancelled successfully'
      };

    } catch (error: any) {
      return {
        error: error.message,
        success: false
      };
    }
  }

  /**
   * Handle upload of generated map image (for remote Foundry instances)
   * Receives base64-encoded image data and saves it to generated-maps folder
   */
  private async handleUploadGeneratedMap(data: any): Promise<any> {
    console.log(`[${MODULE_ID}] Upload generated map request received`, {
      hasFilename: !!data.filename,
      hasImageData: !!data.imageData,
      imageDataLength: data.imageData?.length
    });

    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        console.error(`[${MODULE_ID}] Upload denied - not GM`);
        return { error: 'Access denied', success: false };
      }

      if (!data.filename || typeof data.filename !== 'string') {
        console.error(`[${MODULE_ID}] Upload failed - invalid filename`);
        throw new Error('Filename is required and must be a string');
      }

      if (!data.imageData || typeof data.imageData !== 'string') {
        console.error(`[${MODULE_ID}] Upload failed - invalid image data`);
        throw new Error('Image data is required and must be a base64 string');
      }

      console.log(`[${MODULE_ID}] Validating filename...`);
      // Validate filename for security (prevent path traversal)
      const safeFilename = data.filename.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
      if (!safeFilename.endsWith('.png') && !safeFilename.endsWith('.jpg') && !safeFilename.endsWith('.jpeg')) {
        throw new Error('Only PNG and JPEG images are supported');
      }

      console.log(`[${MODULE_ID}] Converting base64 to blob...`, {
        base64Length: data.imageData.length,
        estimatedSizeMB: (data.imageData.length / 1024 / 1024).toFixed(2)
      });

      // Convert base64 to Blob
      const byteCharacters = atob(data.imageData);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });

      console.log(`[${MODULE_ID}] Creating file object...`, {
        filename: safeFilename,
        blobSize: blob.size
      });

      // Create a File object from the Blob
      const file = new File([blob], safeFilename, { type: 'image/png' });

      console.log(`[${MODULE_ID}] Ensuring upload directory exists...`);

      // Upload to world-specific folder so maps persist even if module is deleted
      // This also keeps maps organized per world
      const worldId = (game as any).world?.id || 'unknown-world';
      const uploadPath = `worlds/${worldId}/ai-generated-maps`;
      try {
        // Use the modern Foundry API (v13+) with fallback for older versions
        const FilePickerAPI = (globalThis as any).foundry?.applications?.apps?.FilePicker?.implementation || (globalThis as any).FilePicker;

        await FilePickerAPI.createDirectory('data', uploadPath, { bucket: null });
        console.log(`[${MODULE_ID}] Directory created/verified: ${uploadPath}`);
      } catch (dirError: any) {
        // Directory might already exist, that's okay
        if (!dirError.message?.includes('EEXIST') && !dirError.message?.includes('already exists')) {
          console.warn(`[${MODULE_ID}] Directory creation warning:`, dirError.message);
        }
      }

      console.log(`[${MODULE_ID}] Uploading to FilePicker...`);
      // Upload using Foundry's FilePicker.upload method with modern API
      const FilePickerAPI = (globalThis as any).foundry?.applications?.apps?.FilePicker?.implementation || (globalThis as any).FilePicker;
      const response = await FilePickerAPI.upload(
        'data',
        uploadPath,
        file,
        {},
        { notify: false }
      );

      console.log(`[${MODULE_ID}] FilePicker.upload response:`, JSON.stringify(response, null, 2));
      console.log(`[${MODULE_ID}] Response keys:`, Object.keys(response || {}));
      console.log(`[${MODULE_ID}] Uploaded generated map to:`, response.path);

      return {
        success: true,
        path: response.path,
        filename: safeFilename,
        message: `Map uploaded successfully to ${response.path}`
      };

    } catch (error: any) {
      console.error(`[${MODULE_ID}] Failed to upload generated map:`, error);
      return {
        error: error.message || 'Failed to upload generated map',
        success: false
      };
    }
  }

  // ===== PHASE 7: TOKEN MANIPULATION HANDLERS =====

  /**
   * Handle move token request
   */
  private async handleMoveToken(data: {
    tokenId: string;
    x: number;
    y: number;
    animate?: boolean
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenId) {
        throw new Error('tokenId is required');
      }
      if (typeof data.x !== 'number' || typeof data.y !== 'number') {
        throw new Error('x and y coordinates are required and must be numbers');
      }

      return await this.dataAccess.moveToken(data);
    } catch (error) {
      throw new Error(`Failed to move token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update token request
   */
  private async handleUpdateToken(data: {
    tokenId: string;
    updates: Record<string, any>
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenId) {
        throw new Error('tokenId is required');
      }
      if (!data.updates || typeof data.updates !== 'object') {
        throw new Error('updates object is required');
      }

      return await this.dataAccess.updateToken(data);
    } catch (error) {
      throw new Error(`Failed to update token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle delete tokens request
   */
  private async handleDeleteTokens(data: { tokenIds: string[] }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenIds || !Array.isArray(data.tokenIds) || data.tokenIds.length === 0) {
        throw new Error('tokenIds array is required and must not be empty');
      }

      return await this.dataAccess.deleteTokens(data);
    } catch (error) {
      throw new Error(`Failed to delete tokens: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get token details request
   */
  private async handleGetTokenDetails(data: { tokenId: string }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenId) {
        throw new Error('tokenId is required');
      }

      return await this.dataAccess.getTokenDetails(data);
    } catch (error) {
      throw new Error(`Failed to get token details: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle toggle token condition request
   */
  private async handleToggleTokenCondition(data: {
    tokenId: string;
    conditionId: string;
    active: boolean
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenId) {
        throw new Error('tokenId is required');
      }
      if (!data.conditionId) {
        throw new Error('conditionId is required');
      }
      if (typeof data.active !== 'boolean') {
        throw new Error('active must be a boolean');
      }

      return await this.dataAccess.toggleTokenCondition(data);
    } catch (error) {
      throw new Error(`Failed to toggle token condition: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle get available conditions request
   */
  private async handleGetAvailableConditions(): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.getAvailableConditions();
    } catch (error) {
      throw new Error(`Failed to get available conditions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle bulk token deletion request
   */
  private async handleDeleteMultipleTokens(data: { tokenIds: string[]; sceneId?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenIds || !Array.isArray(data.tokenIds) || data.tokenIds.length === 0) {
        throw new Error('tokenIds array is required and must not be empty');
      }

      return await this.dataAccess.deleteMultipleTokens(data);
    } catch (error) {
      throw new Error(`Failed to delete multiple tokens: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle token visibility toggle request
   */
  private async handleToggleTokenVisibility(data: { tokenIds: string[]; visible?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenIds || !Array.isArray(data.tokenIds) || data.tokenIds.length === 0) {
        throw new Error('tokenIds array is required and must not be empty');
      }

      return await this.dataAccess.toggleTokenVisibility(data);
    } catch (error) {
      throw new Error(`Failed to toggle token visibility: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle token bar update request
   */
  private async handleUpdateTokenBar(data: {
    tokenId: string;
    bar: 'bar1' | 'bar2';
    attribute?: string;
    value?: number;
    max?: number;
    visible?: boolean;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenId) {
        throw new Error('tokenId is required');
      }
      if (data.bar !== 'bar1' && data.bar !== 'bar2') {
        throw new Error('bar must be either "bar1" or "bar2"');
      }
      if (data.attribute === undefined && data.value === undefined && data.max === undefined && data.visible === undefined) {
        throw new Error('At least one of attribute, value, max, or visible must be provided');
      }

      return await this.dataAccess.updateTokenBar(data);
    } catch (error) {
      throw new Error(`Failed to update token bar: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle token selection request
   */
  private async handleSelectTokens(data: { tokenIds: string[]; replace?: boolean }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenIds || !Array.isArray(data.tokenIds) || data.tokenIds.length === 0) {
        throw new Error('tokenIds array is required and must not be empty');
      }

      return await this.dataAccess.selectTokens(data);
    } catch (error) {
      throw new Error(`Failed to select tokens: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle create combat request
   */
  private async handleCreateCombat(data: {
    sceneId?: string;
    tokenIds?: string[];
    rollInitiative?: boolean;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      const createCombatRequest: {
        sceneId?: string;
        tokenIds?: string[];
        rollInitiative?: boolean;
      } = {};
      if (data.sceneId !== undefined) createCombatRequest.sceneId = data.sceneId;
      if (data.tokenIds !== undefined) createCombatRequest.tokenIds = data.tokenIds;
      if (data.rollInitiative !== undefined) createCombatRequest.rollInitiative = data.rollInitiative;

      return await this.dataAccess.createCombat(createCombatRequest);
    } catch (error) {
      throw new Error(`Failed to create combat: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle add combatant request
   */
  private async handleAddCombatant(data: {
    tokenIds: string[];
    rollInitiative?: boolean;
    hidden?: boolean;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.tokenIds || !Array.isArray(data.tokenIds) || data.tokenIds.length === 0) {
        throw new Error('tokenIds array is required and must not be empty');
      }

      const addCombatantRequest: {
        tokenIds: string[];
        rollInitiative?: boolean;
        hidden?: boolean;
      } = {
        tokenIds: data.tokenIds,
      };
      if (data.rollInitiative !== undefined) addCombatantRequest.rollInitiative = data.rollInitiative;
      if (data.hidden !== undefined) addCombatantRequest.hidden = data.hidden;

      return await this.dataAccess.addCombatant(addCombatantRequest);
    } catch (error) {
      throw new Error(`Failed to add combatant: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle remove combatant request
   */
  private async handleRemoveCombatant(data: { combatantIds: string[] }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.combatantIds || !Array.isArray(data.combatantIds) || data.combatantIds.length === 0) {
        throw new Error('combatantIds array is required and must not be empty');
      }

      return await this.dataAccess.removeCombatant({ combatantIds: data.combatantIds });
    } catch (error) {
      throw new Error(`Failed to remove combatant: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update initiative request
   */
  private async handleUpdateInitiative(data: {
    updates: Array<{ combatantId: string; initiative?: number }>;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.updates || !Array.isArray(data.updates) || data.updates.length === 0) {
        throw new Error('updates array is required and must not be empty');
      }

      return await this.dataAccess.updateInitiative({ updates: data.updates });
    } catch (error) {
      throw new Error(`Failed to update initiative: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle next turn request
   */
  private async handleNextTurn(): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.nextTurn();
    } catch (error) {
      throw new Error(`Failed to advance combat turn: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle end combat request
   */
  private async handleEndCombat(): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.endCombat();
    } catch (error) {
      throw new Error(`Failed to end combat: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle use item request (cast spell, use ability, consume item, etc.)
   */
  private async handleUseItem(data: {
    actorIdentifier: string;
    itemIdentifier: string;
    targets?: string[];
    options?: {
      consume?: boolean;
      configureDialog?: boolean;
      spellLevel?: number;
      versatile?: boolean;
    };
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorIdentifier) {
        throw new Error('actorIdentifier is required');
      }
      if (!data.itemIdentifier) {
        throw new Error('itemIdentifier is required');
      }

      return await this.dataAccess.useItem({
        actorIdentifier: data.actorIdentifier,
        itemIdentifier: data.itemIdentifier,
        targets: data.targets,
        options: data.options,
      });
    } catch (error) {
      throw new Error(`Failed to use item: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle search character items request
   */
  private async handleSearchCharacterItems(data: {
    characterIdentifier: string;
    query?: string;
    type?: string;
    category?: string;
    limit?: number;
  }): Promise<any> {
    try {
      // SECURITY: Silent GM validation
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.characterIdentifier) {
        throw new Error('characterIdentifier is required');
      }

      return await this.dataAccess.searchCharacterItems({
        characterIdentifier: data.characterIdentifier,
        query: data.query,
        type: data.type,
        category: data.category,
        limit: data.limit,
      });
    } catch (error) {
      throw new Error(`Failed to search character items: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle add item to actor request
   */
  private async handleAddItemToActor(data: {
    actorId: string;
    source: { compendiumId: string; itemId: string } | { itemData: Record<string, unknown> };
    quantity?: number;
    equipped?: boolean;
    attuned?: boolean;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }
      if (!data.source) {
        throw new Error('source is required');
      }

      return await this.dataAccess.addItemToActor(data);
    } catch (error) {
      throw new Error(`Failed to add item to actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle remove item from actor request
   */
  private async handleRemoveItemFromActor(data: {
    actorId: string;
    itemId: string;
    quantity?: number;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }
      if (!data.itemId) {
        throw new Error('itemId is required');
      }

      return await this.dataAccess.removeItemFromActor(data);
    } catch (error) {
      throw new Error(`Failed to remove item from actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update actor item request
   */
  private async handleUpdateActorItem(data: {
    actorId: string;
    itemId: string;
    updates: {
      equipped?: boolean;
      attuned?: boolean;
      quantity?: number;
      name?: string;
      description?: string;
    };
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.actorId) {
        throw new Error('actorId is required');
      }
      if (!data.itemId) {
        throw new Error('itemId is required');
      }
      if (!data.updates) {
        throw new Error('updates is required');
      }

      return await this.dataAccess.updateActorItem(data);
    } catch (error) {
      throw new Error(`Failed to update actor item: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle transfer item between actors request
   */
  private async handleTransferItemBetweenActors(data: {
    sourceActorId: string;
    targetActorId: string;
    itemId: string;
    quantity?: number;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.sourceActorId) {
        throw new Error('sourceActorId is required');
      }
      if (!data.targetActorId) {
        throw new Error('targetActorId is required');
      }
      if (!data.itemId) {
        throw new Error('itemId is required');
      }

      return await this.dataAccess.transferItemBetweenActors(data);
    } catch (error) {
      throw new Error(`Failed to transfer item between actors: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async handleLevelUp(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.levelUp(data);
    } catch (error) {
      throw new Error(`Failed to level up actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async handleGrantXP(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.grantXP(data);
    } catch (error) {
      throw new Error(`Failed to grant XP: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async handleAddClassFeature(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.addClassFeature(data);
    } catch (error) {
      throw new Error(`Failed to add class feature: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async handleLearnSpell(data: any): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();
      return await this.dataAccess.learnSpell(data);
    } catch (error) {
      throw new Error(`Failed to learn spell: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ===== ROLL TABLE QUERIES =====
  /**
   * Handle roll table execution
   */
  private async handleRollTableRoll(data: { tableId: string; rolls?: number; formula?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) return { error: 'Access denied', success: false };
      this.dataAccess.validateFoundryState();
      if (!data.tableId) throw new Error('tableId is required');
      return await this.dataAccess.rollTable(data);
    } catch (error) {
      throw new Error(`Failed to roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list roll tables
   */
  private async handleRollTableList(data: { folderId?: string; search?: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) return { error: 'Access denied', success: false };
      this.dataAccess.validateFoundryState();
      return await this.dataAccess.listRollTables(data);
    } catch (error) {
      throw new Error(`Failed to list roll tables: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle create roll table
   */
  private async handleRollTableCreate(data: {
    name: string;
    formula?: string;
    description?: string;
    results?: Array<{
      range: [number, number];
      text: string;
      weight?: number;
      type?: number;
      documentCollection?: string;
      documentId?: string;
    }>;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) return { error: 'Access denied', success: false };
      this.dataAccess.validateFoundryState();
      if (!data.name) throw new Error('name is required');
      return await this.dataAccess.createRollTable(data);
    } catch (error) {
      throw new Error(`Failed to create roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle add result to roll table
   */
  private async handleRollTableAddResult(data: { tableId: string; result: { range?: [number, number]; text: string; weight?: number; type?: number; documentCollection?: string; documentId?: string } }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) return { error: 'Access denied', success: false };
      this.dataAccess.validateFoundryState();
      if (!data.tableId) throw new Error('tableId is required');
      return await this.dataAccess.addRollTableResult(data);
    } catch (error) {
      throw new Error(`Failed to add result to roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle delete roll table
   */
  private async handleRollTableDelete(data: { tableId: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) return { error: 'Access denied', success: false };
      this.dataAccess.validateFoundryState();
      if (!data.tableId) throw new Error('tableId is required');
      return await this.dataAccess.deleteRollTable(data);
    } catch (error) {
      throw new Error(`Failed to delete roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle create macro request
   */
  private async handleCreateMacro(data: {
    name: string;
    type: 'script' | 'chat';
    content: string;
    scope?: 'global' | 'actor';
    actorId?: string;
    img?: string;
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.name) throw new Error('name is required');
      if (!data.type) throw new Error('type is required');
      if (!data.content) throw new Error('content is required');

      return await this.dataAccess.createMacro(data);
    } catch (error) {
      throw new Error(`Failed to create macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle execute macro request
   */
  private async handleExecuteMacro(data: { macroId: string; args?: any[] }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.macroId) throw new Error('macroId is required');

      return await this.dataAccess.executeMacro(data);
    } catch (error) {
      throw new Error(`Failed to execute macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle list macros request
   */
  private async handleListMacros(data: { scope?: 'global' | 'actor'; type?: 'script' | 'chat' } = {}): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      return await this.dataAccess.listMacros(data);
    } catch (error) {
      throw new Error(`Failed to list macros: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle update macro request
   */
  private async handleUpdateMacro(data: {
    macroId: string;
    updates: { name?: string; content?: string; img?: string };
  }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.macroId) throw new Error('macroId is required');
      if (!data.updates || typeof data.updates !== 'object') throw new Error('updates is required');

      return await this.dataAccess.updateMacro(data);
    } catch (error) {
      throw new Error(`Failed to update macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Handle delete macro request
   */
  private async handleDeleteMacro(data: { macroId: string }): Promise<any> {
    try {
      const gmCheck = this.validateGMAccess();
      if (!gmCheck.allowed) {
        return { error: 'Access denied', success: false };
      }

      this.dataAccess.validateFoundryState();

      if (!data.macroId) throw new Error('macroId is required');

      return await this.dataAccess.deleteMacro(data);
    } catch (error) {
      throw new Error(`Failed to delete macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

}
