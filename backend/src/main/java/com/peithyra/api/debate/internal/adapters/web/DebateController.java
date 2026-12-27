package com.peithyra.api.debate.internal.adapters.web;

import com.peithyra.api.debate.internal.adapters.web.dto.ApiErrorResponse;
import com.peithyra.api.debate.internal.adapters.web.dto.CreateDebateRequest;
import com.peithyra.api.debate.internal.adapters.web.dto.EndTurnRequest;
import com.peithyra.api.debate.internal.adapters.web.dto.JoinDebateRequest;
import com.peithyra.api.debate.internal.adapters.web.dto.SetParticipantReadyRequest;
import com.peithyra.api.debate.internal.application.dto.*;
import com.peithyra.api.debate.internal.application.port.in.CreateDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.EndTurnUseCase;
import com.peithyra.api.debate.internal.application.port.in.JoinDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.LeaveDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.ListDebatesUseCase;
import com.peithyra.api.debate.internal.application.port.in.ReadDebateUseCase;
import com.peithyra.api.debate.internal.application.port.in.SetParticipantReadyUseCase;
import com.peithyra.api.identity.UserView;
import com.peithyra.api.identity.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;


@RestController
@RequestMapping("/api/debates")
public class DebateController {

    private final CreateDebateUseCase createDebateUseCase;
    private final ListDebatesUseCase listDebatesUseCase;
    private final ReadDebateUseCase readDebateUseCase;
    private final JoinDebateUseCase joinDebateUseCase;
    private final LeaveDebateUseCase leaveDebateUseCase;
    private final SetParticipantReadyUseCase setParticipantReadyUseCase;
    private final EndTurnUseCase endTurnUseCase;

    public DebateController(
            CreateDebateUseCase createDebateUseCase,
            ListDebatesUseCase listDebatesUseCase,
            ReadDebateUseCase readDebateUseCase,
            JoinDebateUseCase joinDebateUseCase,
            LeaveDebateUseCase leaveDebateUseCase,
            SetParticipantReadyUseCase setParticipantReadyUseCase,
            EndTurnUseCase endTurnUseCase
    ) {
        this.createDebateUseCase = createDebateUseCase;
        this.listDebatesUseCase = listDebatesUseCase;
        this.readDebateUseCase = readDebateUseCase;
        this.joinDebateUseCase = joinDebateUseCase;
        this.leaveDebateUseCase = leaveDebateUseCase;
        this.setParticipantReadyUseCase = setParticipantReadyUseCase;
        this.endTurnUseCase = endTurnUseCase;
    }

    @PostMapping
    @ApiResponse(responseCode = "201", description = "Debate created", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "409", description = "Already participating in an active debate",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public ResponseEntity<CreateDebateResponse> createDebate(@RequestBody @Valid CreateDebateRequest request, @CurrentUser UserView currentUser) {
        CreateDebateResponse response = createDebateUseCase.execute(request.toCommand(currentUser.id()));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<PagedResult<DebateSummary>> listDebates(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) int size
    ) {
        PagedResult<DebateSummary> result = listDebatesUseCase.execute(new ListDebateCommand(page, size));
        return ResponseEntity.ok().body(result);

    }

    @GetMapping("/{debateId}")
    public ResponseEntity<DebateDetails> getDebate(@PathVariable UUID debateId) {
        long receivedAt = System.currentTimeMillis();
        var details = readDebateUseCase.execute(debateId);
        long repliedAt = System.currentTimeMillis();
        return ResponseEntity.ok()
                .header("X-Server-Received-At", Long.toString(receivedAt))
                .header("X-Server-Time", Long.toString(repliedAt))
                .body(details);
    }

    @PostMapping("/{debateId}/join")
    @ApiResponse(responseCode = "409", description = "Debate or requested side unavailable, or already participating")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void joinDebate(@PathVariable UUID debateId, @RequestBody @Valid JoinDebateRequest request, @CurrentUser UserView currentUser) {
        joinDebateUseCase.execute(request.toCommand(debateId, currentUser.id()));
    }

    @PostMapping("/{debateId}/leave")
    @ApiResponse(responseCode = "409", description = "Debate is no longer waiting")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveDebate(@PathVariable UUID debateId, @CurrentUser UserView currentUser) {
        leaveDebateUseCase.execute(debateId, currentUser.id());
    }
    @PutMapping("/{debateId}/ready")
    @ApiResponse(responseCode = "409", description = "Debate is not waiting for readiness")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setParticipantReady(@PathVariable UUID debateId, @RequestBody @Valid SetParticipantReadyRequest request, @CurrentUser UserView currentUser) {
        setParticipantReadyUseCase.execute(debateId, currentUser.id(), request.ready());
    }

    @PostMapping("/{debateId}/end-turn")
    @ApiResponse(responseCode = "409", description = "Debate or intervention is not active")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void endTurn(
            @PathVariable UUID debateId,
            @RequestBody @Valid EndTurnRequest request,
            @CurrentUser UserView currentUser
    ) {
        endTurnUseCase.execute(debateId, currentUser.id(), request.turnNumber(), request.interventionNumber());
    }
}
